import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Corrections checked against the MSME NIC list. See SOURCES.md.
const fixes = {20203:'20303',65020:'65200',88230:'84230',95494:'85494'}
for (let i = 3; i <= 8; i++) fixes['9690'+i] = '9609'+i

for (const [edition, file] of [[1998,'nic98_7may08'], [2008,'nic_2008_17apr09']]) {
  const raw = readFileSync(join(process.argv[2], file+'.raw'), 'utf8')
    .replaceAll('\uFFFDamel','camel').replaceAll('caf\uFFFD','caf\u00e9').replaceAll('\uFFFD','')
    .replaceAll('\r','').replace(/\f(?:\d+\n)?Group Class Sub-\n[Cc]lass\nDescription\n(?:\d+\n)?/g,'')
  const rows = {}
  let current
  for (const line of raw.split('\n')) {
    const match = line.match(/^(?:\d{3} )?(?:\d{4} )?(\d{5}) (.+)/)
    if (match) {
      const [,code,label] = match
      current = edition === 2008 ? fixes[code] ?? code : code
      if (Object.hasOwn(rows,current)) throw Error('Duplicate: '+current)
      rows[current] = label
      if (current === '99000') break
    } else if (/^(?:\d{2,4}(?: |$)|DIVISION|TABULATION|Section |SECTION |Division |This class |-|\f)/.test(line)) {
      current = null
    } else if (current && line.trim()) rows[current] += ' '+line.trim()
  }
  if (edition === 2008) rows['60200'] = 'Television programming and broadcasting activities'
  for (const code in rows) {
    rows[code] = rows[code].split(/\s*\[|\s+\((?:[Ii]ncludes|[Tt]his |[Ee]xcludes)/)[0].trim()
    if (!rows[code]) throw Error(code)
  }
  console.log(edition,Object.keys(rows).length)
  writeFileSync(new URL('../data/nic'+edition+'.json',import.meta.url),JSON.stringify(rows,null,2)+'\n')
}

