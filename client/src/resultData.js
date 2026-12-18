export const filters = {
  All: () => true,
  Valid: r => r.valid,
  Invalid: r => !r.valid,
  Companies: r => r.entityType === 'Company',
  LLPs: r => r.entityType === 'LLP',
  Matched: r => r.verification === 'Matched',
  'Not Found': r => r.verification === 'Not Found'
}

export function industryText(fields) {
  return fields.industries?.map(i => 'NIC '+i.edition+' · '+i.description).join(' | ') ?? ''
}

export function selectResults(rows,filter,query) {
  const needle = query.trim().toLowerCase()
  return rows.filter(row => filters[filter](row) && (!needle ||
    [row.normalized, row.normalized.replace('-',''), row.original, row.entity?.name, row.fields.stateName, row.fields.state,
      row.fields.companyTypeName, row.fields.year, row.fields.industry, row.entity?.businessActivity]
      .some(value=>value?.toLowerCase().includes(needle))))
}

export function exportRecord(row) {
  const { fields:f, entity:e } = row
  return {
    'CIN / LLPIN': row.normalized,
    'Original ID': row.original,
    'Status': row.valid ? 'Valid' : 'Invalid',
    'Entity type': row.entityType,
    'Local database': row.verification,
    'Registered name': e?.name,
    'Listing status': f.listingStatus,
    'State code': f.state,
    'State / UT': f.stateName,
    'Incorporation year': f.year,
    'Type code': f.companyType,
    'Company type': f.companyTypeName,
    'Industry code': f.industry,
    'Industry descriptions': industryText(f),
    'Serial number': f.serial,
    'Industry notes': row.warnings.join(' | '),
    'Error details': row.errors.map(err=>err.message).join(' | '),
    'Registration date': e?.registrationDate,
    'Registered office': e?.registeredOffice,
    'Registrar': e?.registrar,
    'Registry status': e?.status,
    'Authorized capital (INR)': e?.authorizedCapitalInr,
    'Paid-up capital (INR)': e?.paidUpCapitalInr,
    'Contribution (INR)': e?.contributionInr,
    'Business activity': e?.businessActivity,
    'Source as of': e?.sourceAsOf,
    'Retrieved on': e?.retrievedOn,
    'Profile source': e?.sourceUrl,
    'Activity source': e?.activitySource
  }
}

export async function buildExport(rows,format) {
  if (!rows.length) throw new Error('No rows to export.')
  const records = rows.map(exportRecord)
  const headers = Object.keys(records[0])
  if (format === 'csv') {
    const {default:Papa} = await import('papaparse')
    // Prevent spreadsheet programs executing formula-like user input.
    const csv = Papa.unparse(records,{columns:headers,escapeFormulae:/^[\s\u0000-\u001f]*[=+\-@]|^[\t\r\n]/})
    return new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'})
  }
  const {default:write} = await import('write-excel-file/universal-single-thread')
  const sheet = [
    headers.map(value=>({value,fontWeight:'bold',backgroundColor:'#74358B',color:'#FFFFFF'})),
    ...records.map((record,i)=>headers.map(key=>{
      const value = record[key] ?? ''
      return {value,type:typeof value==='number'?Number:String,
        backgroundColor:i%2?'#F7F2FA':'#FFFFFF',wrap:true}
    }))
  ]
  const columns = headers.map(key=>({width: Math.min(50,Math.max(16,key.length+5,...records.map(r=>String(r[key]??'').length+3)))}))
  return write(sheet,{sheet:'EntityLens',columns,stickyRowsCount:1,stickyColumnsCount:1}).toBlob()
}

export async function downloadResults(rows,format,scope) {
  const file = await buildExport(rows,format)
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = 'EntityLens-'+scope+'-'+rows.length+'.'+format
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
