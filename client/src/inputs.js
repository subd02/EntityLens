import { formats, normalize } from '@entitylens/shared'

export function splitIds(text) {
  return text.split(/[,\r\n\t]/).filter(value => value.trim())
}

export function mergeRows(rows) {
  const seen = new Set()
  const unique = []
  let duplicates = 0
  for (const row of rows) {
    const key = normalize(row.value)
    if (!key) continue
    if (seen.has(key)) {
      duplicates++
      continue
    }
    seen.add(key)
    unique.push(row)
  }
  if (unique.length > formats.batchLimit) {
    throw new RangeError('This would give you '+unique.length+' unique IDs. The limit is '+formats.batchLimit+'. No IDs were added.')
  }
  return { unique, duplicates }
}

export function extractIds(rows) {
  const data = rows.filter(row => row.some(cell => String(cell ?? '').trim()))
  const specific = []
  const generic = []
  data[0]?.forEach((cell,index) => {
    // Preserve digits so a first data row like CIN-1234 is never a header.
    const title = String(cell).toLowerCase().replace(/[\s/_-]/g,'')
    if (['cin','llpin','cinllpin','llpincin','corporateidentitynumber','corporateidentificationnumber','limitedliabilitypartnershipidentificationnumber'].includes(title)) specific.push(index)
    else if (['id','ids','entityid'].includes(title)) generic.push(index)
  })
  const columns = specific.length ? specific : generic
  if (columns.length) data.shift()
  else if (data.some(row => row.filter(v => String(v ?? '').trim()).length > 1)) {
    throw new Error('For multiple columns, add a CIN or LLPIN header above each ID column.')
  }
  const ids = data.flatMap(row => (columns.length ? columns.map(i=>row[i]) : row)
    .flatMap(value => splitIds(String(value ?? ''))))
  if (!ids.length) throw new Error('No IDs found. Check the first sheet and ID column.')
  return ids
}

export async function readIds(file) {
  let rows
  if (/\.csv$/i.test(file.name)) {
    const { default: Papa } = await import('papaparse')
    const result = Papa.parse(await file.text(), {skipEmptyLines:'greedy'})
    if (result.errors.some(error=>error.code !== 'UndetectableDelimiter')) throw new Error('Check the CSV quotes and column count.')
    rows = result.data
  } else if (/\.xlsx$/i.test(file.name)) {
    const { readSheet } = await import('read-excel-file/universal-single-thread')
    try {
      rows = await readSheet(await file.arrayBuffer(),1)
    } catch {
      throw new Error('Cannot read the workbook. Choose an unprotected .xlsx file.')
    }
  } else throw new Error('Choose a CSV or .xlsx file.')
  return extractIds(rows)
}
