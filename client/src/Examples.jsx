import React, {useEffect,useRef,useState} from 'react'
import { Building2, Users, X, ChevronDown, Search } from 'lucide-react'

export default function Examples({examples,busy,choose}) {
  const [records,setRecords] = useState([])
  const [term,setTerm] = useState('')
  const dialog = useRef(null)
  useEffect(()=>{
    fetch('/api/reference').then(r=>r.json()).then(data=>setRecords(data.examples||[]))
      .catch(()=>setRecords([]))
  },[])
  const needle = term.toLowerCase().trim()
  const visible = records.filter(r=>[r.name,r.identifier,r.identifier.replace('-','')].some(value=>value.toLowerCase().includes(needle)))
  function add(items) {
    dialog.current.close()
    choose(items.map(r=>r.identifier).join('\n'))
  }
  return <>
    <div className="examples">Try{examples.map(([Icon,name,value])=>
      <button key={name} disabled={busy} onClick={()=>choose(value)}><Icon/>{name}</button>)}
      {!!records.length && <button disabled={busy} className="browse" onClick={()=>{setTerm('');dialog.current.showModal()}}>Browse all ({records.length})<ChevronDown/></button>}
    </div>
    <dialog className="picker" ref={dialog} aria-label="Example companies and LLPs">
      <div className="pick-title"><h2>Companies and LLPs</h2><button aria-label="Close examples" onClick={()=>dialog.current.close()}><X/></button></div>
      <label className="search"><Search/><input type="search" value={term} placeholder="Search by name or ID" aria-label="Search examples" onChange={e=>setTerm(e.target.value)}/></label>
      <div className="pick-list">
        {visible.map(item=><button key={item.identifier} onClick={()=>add([item])}>
          {item.entityType==='LLP'?<Users/>:<Building2/>}
          <span>{item.name}<small>{item.identifier}</small></span>
        </button>)}
        {!visible.length && <p>No matching records.</p>}
      </div>
      <button className="primary" disabled={!visible.length} onClick={()=>add(visible)}>Add {term?'matching':'all'} IDs ({visible.length})</button>
    </dialog>
  </>
}
