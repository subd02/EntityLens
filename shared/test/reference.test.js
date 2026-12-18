import test from 'node:test'
import assert from 'node:assert/strict'
import { formats, listings, companyTypes, states, lookupState, lookupIndustry } from '@entitylens/shared'
import older from '../data/nic1998.json' with { type: 'json' }
import newer from '../data/nic2008.json' with { type: 'json' }

for (const [edition, table, count] of [['1998',older,1021],['2008',newer,1302]]) {
  test('NIC '+edition+' keys and descriptions round trip', () => {
    assert.equal(Object.keys(table).length, count)
    for (const [code, description] of Object.entries(table)) {
      assert.match(code, /^[0-9]{5}$/)
      assert.ok(description.trim())
      assert.doesNotMatch(description, /[\uFFFD\x00-\x1F]|Group Class|DIVISION/)
      assert.equal(lookupIndustry(code).find(row => row.edition === edition).description, description)
    }
  })
}
test('edition differences and approximate matches remain visible', () => {
  assert.match(lookupIndustry('01111')[0].description,/food grain/)
  assert.match(lookupIndustry('01111')[1].description,/wheat/)
  assert.equal(lookupIndustry('17110')[0].level,'class')
  assert.match(lookupIndustry('72900')[0].description,/computer/)
  assert.match(lookupIndustry('62099')[0].description,/technology/)
  for (const input of ['99999','1111','toString',1111,null]) assert.deepEqual(lookupIndustry(input),[])
})
test('MSME corrections retain their descriptions', () => {
  for (const [code,pattern] of Object.entries({20303:/yarn/,60200:/Television/,65200:/Reinsurance/,84230:/safety/,85494:/driving/,96093:/Shoe/,96098:/household/})) {
    assert.match(newer[code],pattern)
  }
  for (const code of ['20203','65020','88230','95494','96903','96904','96905','96906','96907','96908']) assert.equal(newer[code],undefined)
})
test('territories and alternatives are distinguishable', () => {
  assert.equal(Object.keys(states).length,37)
  for (const code of Object.keys(states)) assert.match(code,/^[A-Z]{2}$/)
  assert.equal(states.LH,'Ladakh')
  assert.equal(states.UR,'Uttarakhand')
  assert.equal(lookupState('TG').alternative,false)
  for (const code of ['TS','UK','UT','OD']) assert.equal(lookupState(code).alternative,true)
  for (const code of ['XX','constructor',null]) assert.equal(lookupState(code),null)
})
test('company and listing codes', () => {
  assert.equal(Object.keys(companyTypes).length,12)
  assert.match(companyTypes.GAP,/public/)
  assert.match(companyTypes.GAT,/private/)
  assert.deepEqual(Object.keys(listings),['L','U'])
})
test('segment widths and hyphen placement', () => {
  let offset = 0
  for (const [,width,pattern] of formats.cinSegments) {
    assert.match('L17110MH1973PLC016786'.slice(offset,offset+width),pattern)
    offset += width
  }
  assert.equal(offset,formats.cinLength)
  for (const code of ['AAA1234','AAA-1234']) assert.match(code,formats.llpinPattern)
  assert.doesNotMatch('AA-A1234',formats.llpinPattern)
})
