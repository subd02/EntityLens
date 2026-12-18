import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { readIds, extractIds, splitIds, mergeRows } from '../src/inputs.js'

for (const name of ['ids.csv','ids.xlsx']) {
  test(name+' reads ID columns only and deduplicates LLPIN variants', async () => {
    const file = new File([await readFile(new URL('./fixtures/'+name,import.meta.url))],name)
    const values = await readIds(file)
    assert.deepEqual(values,['L85110KA1981PLC013115','AAB-8737','aab8737','AAA-0000'])
    const batch = mergeRows(values.map(value=>({value})))
    assert.equal(batch.duplicates,1)
    assert.equal(batch.unique.length,3)
  })
}
test('split pasted lists, keep invalid codes, reject ambiguous columns',()=>{
  assert.deepEqual(splitIds('AAA1234,\r\nBBB-0012\tbad'),['AAA1234','BBB-0012','bad'])
  assert.deepEqual(extractIds([['ABC1234'],['bad']]),['ABC1234','bad'])
  assert.throws(()=>extractIds([['name','unrelated']]),/header/)
  assert.throws(()=>extractIds([['CIN']]),/No IDs/)
})
test('no partial imports beyond 500 unique entries',()=>{
  const rows = Array.from({length:500},(_,i)=>({value:'AAA'+(1000+i)}))
  assert.equal(mergeRows([...rows,{value:' aaa-1000 '}]).unique.length,500)
  assert.throws(()=>mergeRows([...rows,{value:'AAA9999'}]),/501/)
  assert.equal(rows.length,500)
})

test('a valid LLPIN starting with a header word is still data',()=>{
  assert.deepEqual(extractIds([['CIN-1234'],['AAA1234']]),['CIN-1234','AAA1234'])
  assert.deepEqual(extractIds([['IDS1234']]),['IDS1234'])
})

test('prefer explicit identity columns over row numbers',()=>{
  assert.deepEqual(extractIds([['ID','Name','LLPIN'],[1,'Example','ABC1234']]),['ABC1234'])
  assert.deepEqual(extractIds([['Entity ID'],['ABC1234']]),['ABC1234'])
})
