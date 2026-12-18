import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowUp, Building2, Download, ScanSearch, Users, Layers, FileText } from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import DotGrid from './DotGrid'
import Analyzer from './Analyzer'
import './style.css'
import Results from './Results.jsx'

const examples = [
  [Building2, 'Reliance Industries', 'L17110MH1973PLC019786'],
  [Building2, 'Infosys', 'L85110KA1981PLC013115'],
  [Building2, 'Swiggy', 'L74110KA2013PLC096530'],
  [Building2, 'Tata Motors', 'L29102MH2024PLC427506'],
  [Building2, 'Zoho', 'U62011TN2010PTC075961'],
  [Users, 'Deloitte LLP', 'AAB-8737'],
  [Layers, 'Mixed batch', 'L85110KA1981PLC013115\nAAB-8737\nAAA-1234\nAAA-0000']
]

function Background() {
  const [reduce, setReduce] = useState(false)
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduce(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  return <div className="pattern" aria-hidden="true">
    {reduce ? <div className="static-grid"/> :
      <DotGrid dotSize={17} gap={31} shape="plus" baseColor="#d6a1df" activeColor="#9c42b6"
        intro={false} proximity={145} strength={0.45} swell={0.55} glow={0.12} clickShock={false}/>}
  </div>
}

function Brand() {
  return <a className="brand" href="#top"><ScanSearch size={32} strokeWidth={2.4}/>EntityLens</a>
}

function App() {
  const [batch,setBatch] = useState(null)
  return <>
    <header id="top"><div className="wrap"><Brand/>
      <a className="download" href="/api/dataset" download><Download/>Testing dataset <small>PDF</small></a>
    </div></header>
    <main>
      <section className="hero">
        <Background/>
        <div className="content">
          <h1>CIN &amp; LLPIN <span>Analyzer</span></h1>
          <p>Check Indian company and LLP IDs, spot errors and find matching records.</p>
          <Analyzer examples={examples} onResults={setBatch}/>
        </div>
      </section>
      <div aria-live="polite">{batch && <Results batch={batch}/>}</div>
    </main>
    <footer><div className="wrap">
      <div><Brand/><p>Matches come from a local snapshot of public records.<br/>Check current registration on the <a href="https://www.mca.gov.in/">MCA portal</a>.</p></div>
      <nav><a href="/api/dataset" download><FileText/>Dataset PDF</a><a href="#top">Back to top<ArrowUp/></a></nav>
    </div><div className="wrap base">© {new Date().getFullYear()} EntityLens<span>Submitted IDs are never stored.</span></div></footer>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)




