import React, {useEffect,useRef,useState} from 'react'
import { ChevronDown, Download, ExternalLink, Search, FileSpreadsheet, FileText, ListChecks, CheckCircle2, CircleAlert, Database } from 'lucide-react'
import { downloadResults, filters, selectResults } from './resultData.js'
import './results.css'

function ExportMenu({all,visible}) {
  const menu = useRef(null)
  const [busy,setBusy] = useState(false)
  const [error,setError] = useState('')
  useEffect(()=>{
    function dismiss(e) {
      if (!menu.current.contains(e.target) || e.key==='Escape') menu.current.open = false
    }
    document.addEventListener('pointerdown',dismiss)
    document.addEventListener('keydown',dismiss)
    return ()=>{
      document.removeEventListener('pointerdown',dismiss)
      document.removeEventListener('keydown',dismiss)
    }
  },[])
  async function save(rows,format,scope) {
    menu.current.open = false
    setBusy(true)
    setError('')
    try { await downloadResults(rows,format,scope) }
    catch { setError('Export failed. Try again.') }
    finally { setBusy(false) }
  }
  return <div className="export">
    <details ref={menu}>
      <summary><Download/>{busy?'Exporting…':'Export'}<ChevronDown/></summary>
      <div className="choices">
        {[[all,'All results','all'],[visible,'Filtered results','filtered']].map(([rows,label,scope])=>
          <div key={scope}>
            <b>{label} ({rows.length})</b>
            <div>{[['csv','CSV',FileText],['xlsx','Excel',FileSpreadsheet]].map(([format,title,Icon])=>
              <button key={format} aria-label={label+' as '+title} disabled={busy||!rows.length}
                onClick={()=>save(rows,format,scope)}><Icon/>{title}</button>)}</div>
          </div>)}
      </div>
    </details>
    {error && <span className="invalid" role="alert">{error}</span>}
  </div>
}

const money = new Intl.NumberFormat('en-IN',{currency:'INR',style:'currency',maximumFractionDigits:0})
function Details({row}) {
  const {fields:f,entity:e} = row
  const details = [
    ['Original input',row.original],['Normalized ID',row.normalized],['Serial number',f.serial],
    ['Industry code',f.industry],...(f.industries??[]).map(i=>['NIC '+i.edition,i.description]),
    ['Registered name',e?.name],['Registration date',e?.registrationDate],['Registry status',e?.status],
    ['Registrar of Companies',e?.registrar],['Registered office',e?.registeredOffice],
    ['Business activity',e?.businessActivity],
    ['Authorized capital',e?.authorizedCapitalInr],['Paid-up capital',e?.paidUpCapitalInr],
    ['Contribution obligation',e?.contributionInr],['Source as of',e?.sourceAsOf],['Retrieved on',e?.retrievedOn]
  ]
  return <div className="record">
    <dl>{details.filter(([,value])=>value!=null).map(([label,value])=>
      <div key={label}><dt>{label}</dt><dd>{typeof value==='number'?money.format(value):value}</dd></div>)}</dl>
    {e ? <div className="sources">
      <a href={e.sourceUrl} target="_blank" rel="noreferrer">Public profile <ExternalLink/></a>
      <a href={e.activitySource} target="_blank" rel="noreferrer">Activity source <ExternalLink/></a>
    </div> : <p>{row.valid?'Valid format. No matching record in the local dataset.':'Correct the errors to check this ID against the local dataset.'}</p>}
  </div>
}

function ResultRow({row}) {
  const [open,setOpen] = useState(false)
  const recordRow = useRef(null)
  useEffect(()=>{
    if (open && matchMedia('(max-width:900px)').matches) {
      recordRow.current.scrollIntoView({block:'start',behavior:'instant'})
    }
  },[open])
  const {fields:f,entity:e} = row
  const missing = row.entityType==='LLP'?'N/A':'—'
  return <>
    <tr ref={recordRow} className="result-row">
      <td><button className="expand" aria-expanded={open} onClick={()=>setOpen(!open)}>
        <ChevronDown/><span>{row.original.trim()}{row.normalized!==row.original.trim()&&<small>{row.normalized}</small>}
        {e&&<small>{e.name}</small>}</span>
      </button></td>
      <td><span className={'pill '+(row.valid?'valid':'invalid')}>{row.valid?'Valid':'Invalid'}</span></td>
      <td data-label="Entity">{row.entityType}</td><td data-label="Database">{row.verification}</td>
      <td data-label="Listing">{f.listingStatus||missing}</td><td data-label="State / UT">{f.stateName||f.state||missing}</td>
      <td data-label="Year">{f.year||missing}</td><td data-label="Company type">{f.companyTypeName||f.companyType||missing}</td>
      <td data-label="Errors / notes" className={row.valid&&!row.warnings.length?'no-errors':''}>{row.errors.length ? row.errors.map(err=><div key={err.field} className="issue">{err.message}</div>):!row.warnings.length && '—'}{row.warnings.map(note=><div className="note" key={note}>{note}</div>)}</td>
    </tr>
    {open && <tr><td colSpan={9} className="expanded"><Details row={row}/></td></tr>}
  </>
}

export default function Results({batch}) {
  const {summary,results,duplicates} = batch
  const [filter,setFilter] = useState('All')
  const [query,setQuery] = useState('')
  const visible = selectResults(results,filter,query)
  const section = useRef(null)
  const table = useRef(null)
  useEffect(()=>{ table.current?.scrollTo(0,0) },[filter,query])
  useEffect(()=>{
    section.current.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  },[])
  return <section ref={section} className="results" aria-label="Analysis results">
    <div className="result-title">
      <div><h2>Analysis results</h2>
        <p>{summary.companies} {summary.companies===1?'company':'companies'} · {summary.llps} {summary.llps===1?'LLP':'LLPs'}{summary.unknown>0?' · '+summary.unknown+' unknown':''} · {duplicates} {duplicates===1?'duplicate':'duplicates'} removed</p>
      </div>
      <ExportMenu all={results} visible={visible}/>
    </div>
    <div className="metrics">
      {[[ListChecks,'Total IDs',summary.total],[CheckCircle2,'Valid',summary.valid],[CircleAlert,'Invalid',summary.invalid],[Database,'Matched',summary.matched]].map(([Icon,label,count])=>
        <div key={label}><Icon/><span>{label}</span><strong>{count}</strong></div>)}
    </div>
    <div className="tools">
      <div className="filters">{Object.keys(filters).map(label=>
        <button key={label} aria-pressed={label===filter} onClick={()=>setFilter(label)}>{label}</button>)}</div>
      <label className="search"><Search/><input type="search" aria-label="Search results" placeholder="Search ID, name or state" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    </div>
    <p role="status">Showing {visible.length} of {results.length} IDs</p>
    {visible.length ? <div className="table" ref={table} tabIndex={0} role="region" aria-label="ID results">
      <table><thead><tr>{['ID / Registered name','Status','Entity','Database','Listing','State / UT','Year','Company type','Errors / notes'].map(h=><th key={h}>{h}</th>)}</tr></thead>
        <tbody>{visible.map(row=><ResultRow key={row.normalized} row={row}/>)}</tbody>
      </table></div> :
      <div className="empty">No IDs match. <button onClick={()=>{setQuery('');setFilter('All')}}>Reset filters</button></div>}
    <p className="caption">Matches reflect the local dataset. Registration details may have changed.</p>
  </section>
}

