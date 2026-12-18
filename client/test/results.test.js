import test from 'node:test'
import assert from 'node:assert/strict'
import { readSheet } from 'read-excel-file/universal-single-thread'
import Papa from 'papaparse'
import { validateId } from '@entitylens/shared'
import { selectResults,buildExport } from '../src/resultData.js'
import { readIds } from '../src/inputs.js'
import entities from '../../server/src/data/entities.json' with { type:'json' }

const rows = ['l85110ka1981plc013115','AAB8737','AAA-0000','ZZZ1234','=1+2'].map(id=>{
  const r = validateId(id)
  const entity = entities.find(e=>e.identifier===r.normalized)
  return {...r,entity,verification:r.valid ? entity?'Matched':'Not Found':'Skipped'}
})

test('search and filters combine without changing all results',()=>{
  assert.equal(selectResults(rows,'Companies','infosys').length,1)
  assert.equal(selectResults(rows,'Valid','kARNAtaka').length,1)
  assert.equal(selectResults(rows,'Invalid','infosys').length,0)
  assert.equal(selectResults(rows,'LLPs','').length,3)
  assert.equal(selectResults(rows,'Matched','').length,2)
  assert.equal(selectResults(rows,'Not Found','').length,1)
  assert.equal(rows.length,5)
})

test('compact LLPIN searches also find hyphenated records',()=>{
  const [record] = selectResults(rows,'LLPs','zzz1234')
  assert.equal(record.normalized,'ZZZ-1234')
})

for (const format of ['csv','xlsx']) {
  for (const filtered of [true,false]) {
    test(format+' '+(filtered?'filtered':'all')+' download round trip',async()=>{
      const selected = filtered ? selectResults(rows,'Matched','infosys') : rows
      const file = new File([await buildExport(selected,format)],'export.'+format)
      const data = format==='csv' ? Papa.parse(await file.text()).data : await readSheet(await file.arrayBuffer())
      assert.equal(data.length,filtered?2:6)
      const cell = (i,key)=>data[i][data[0].indexOf(key)]
      assert.equal(cell(1,'Original ID'),rows[0].original)
      assert.equal(cell(1,'Registered name'),'INFOSYS LIMITED')
      assert.equal(cell(1,'Serial number'),'013115')
      assert.equal(String(cell(1,'Paid-up capital (INR)')),'20278293815')
      if (!filtered) {
        assert.equal(cell(2,'CIN / LLPIN'),'AAB-8737')
        assert.match(cell(3,'Error details'),/9999/)
        assert.equal(cell(5,'Original ID'),format==='csv'?"'=1+2":'=1+2')
      } else assert.deepEqual(await readIds(file),['L85110KA1981PLC013115'])
    })
  }
}
