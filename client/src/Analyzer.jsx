import Examples from './Examples'
import { useAutoAnimate } from '@formkit/auto-animate/react'
import React, { useRef, useState } from 'react'
import { ArrowRight, CheckCircle2, CircleAlert, Trash2, Upload, X } from 'lucide-react'
import { formats, validateId } from '@entitylens/shared'
import { mergeRows, readIds, splitIds } from './inputs'

let sequence = 0
const row = (value='') => ({key:++sequence,value})
const limit = formats.batchLimit

export default function Analyzer({examples,onResults}) {
  const [rows,setRows] = useState(()=>[row()])
  const [notice,setNotice] = useState('')
  const [error,setError] = useState('')
  const [busy,setBusy] = useState('')
  const list = useRef(null)
  const [animate] = useAutoAnimate({duration:180})
  const file = useRef(null)
  const removed = useRef(0)
  const {unique,duplicates} = mergeRows(rows)
  const firstKeys = new Set(unique.map(item=>item.key))

  function reset() {
    setError('')
    setNotice('')
    onResults(null)
  }
  function focus(index) {
    requestAnimationFrame(()=>list.current?.querySelectorAll('.id-row input')[index]?.focus())
  }
  function commit(items, message='') {
    const {unique,duplicates} = mergeRows(items)
    removed.current = (!unique.length ? 0 : removed.current) + duplicates
    reset()
    setRows(unique.length === limit ? unique : [...unique,items.find(r=>!r.value.trim()) ?? row()])
    setNotice([message,duplicates ? duplicates+' duplicate'+(duplicates===1?'':'s')+' removed' : ''].filter(Boolean).join(' · '))
    return unique
  }
  function change(index,value) {
    if (/[,\r\n\t]/.test(value)) {
      const parts = splitIds(value).map(row)
      try {
        const next = commit([...rows.slice(0,index),...parts,...rows.slice(index+1)])
        focus(Math.min(index+parts.length,next.length,limit-1))
      } catch (e) { setError(e.message) }
      return
    }
    reset()
    const next = rows.map((r,i)=>i===index ? {...r,value} : r)
    if (!next.some(r=>r.value.trim())) removed.current = 0
    if (next.at(-1).value.trim() && next.length<limit) next.push(row())
    if (!value.trim() && index===next.length-2 && !next.at(-1).value.trim()) next.pop()
    setRows(next)
  }
  async function upload(event) {
    const selected = event.target.files[0]
    event.target.value=''
    if (!selected) return
    setBusy('Reading…')
    setError('')
    try {
      const values = await readIds(selected)
      commit([...rows,...values.map(row)],'Read '+values.length+' IDs from '+selected.name)
    } catch (e) { setError(e.message) }
    finally { setBusy('') }
  }
  async function submit(event) {
    event.preventDefault()
    const ids = commit(rows).map(r=>r.value)
    if (!ids.length) return focus(0)
    setBusy('Analyzing…')
    try {
      const response = await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids}),signal:AbortSignal.timeout(20000)})
      const data = await response.json()
      if (response.ok) onResults({...data,duplicates:data.duplicates+removed.current})
      else setError(data.error)
    } catch (e) {
      setError(e.name==='TimeoutError'?'Analysis timed out. Your IDs are still here. Try again.':'Could not reach the analyzer. Please try again.')
    } finally { setBusy('') }
  }
  return <>
    <form ref={list} onSubmit={submit}>
      <div className="toolbar">
        <strong>Enter IDs</strong><span>{unique.length} / {limit}</span>
        <button type="button" disabled={!!busy||!unique.length} onClick={()=>{commit([]);focus(0)}}><Trash2/>Clear all</button>
      </div>
      <div className="row-list" ref={animate} onBlur={event=>{
        if (!list.current.contains(event.relatedTarget) && duplicates) commit(rows)
      }}>
        {rows.map(({key,value},i)=>{
          const result = value.trim() ? validateId(value) : null
          const duplicate = result && !firstKeys.has(key)
          const hint = duplicate ? 'Duplicate ID' : result?.errors.map(e=>e.message).join(' ')
          return <div className="id-row" key={key}>
            <span>{String(i+1).padStart(2,'0')}</span>
            <input aria-label={'CIN or LLPIN '+(i+1)} placeholder={i?'Enter another ID':'Type or paste CINs or LLPINs'}
              value={value} autoComplete="off" spellCheck="false" disabled={!!busy}
              onChange={e=>change(i,e.target.value)}
              onPaste={e=>{
                const text = e.clipboardData.getData('text')
                if (/[,\r\n\t]/.test(text)) {
                  e.preventDefault()
                  if (text.trim()) change(i,text)
                }
              }}
              onKeyDown={e=>{
                if (e.key==='Enter' && i<rows.length-1) {
                  e.preventDefault()
                  focus(i+1)
                }
              }}/>
            {result && <>
              <span role="img" title={hint||'Valid format'} aria-label={hint||'Valid format'}>
                {hint ? <CircleAlert className="invalid"/> : <CheckCircle2 className="valid"/>}
              </span>
              <button type="button" aria-label={'Delete row '+(i+1)} disabled={!!busy}
                onClick={()=>{commit(rows.filter(r=>r.key!==key));focus(Math.min(i,unique.length-1))}}><X/></button>
            </>}
          </div>
        })}
      </div>
      <div className="actions">
        <input ref={file} hidden type="file" accept=".csv,.xlsx" onChange={upload}/>
        <button type="button" disabled={!!busy} onClick={()=>file.current.click()}><Upload/>Upload file <span>CSV, XLSX</span></button>
        <button className="primary" disabled={!!busy||!unique.length}>{busy||'Analyze'}<ArrowRight/></button>
      </div>
    </form>
    {error ? <div role="alert" className="invalid">{error}</div> :
      <div role="status">{duplicates ? 'Duplicate IDs will be removed automatically.' : notice}</div>}
    <Examples examples={examples} busy={!!busy} choose={value=>{
      try {
        const added = splitIds(value).map(row)
        const next = commit([...rows,...added])
        focus(Math.max(0,next.length-1))
      } catch (e) { setError(e.message) }
    }}/>
  </>
}
