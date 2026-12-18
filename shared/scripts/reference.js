import PDFDocument from 'pdfkit'
import snapshots from '../../server/src/data/entities.json' with { type: 'json' }
import { createWriteStream } from 'node:fs'
import { editions, states, listings, companyTypes, alternatives, validateId, formats, minYear } from '../index.js'

const pdf = new PDFDocument({size:'A4',margin:0,autoFirstPage:false,info:{Title:'EntityLens | Testing reference'}})
pdf.pipe(createWriteStream(new URL('../../client/public/entitylens-reference.pdf', import.meta.url)))
const codes = [...new Set(Object.values(editions).flatMap(Object.keys))].sort()
let page = 0, y
const navy = '#152d46', teal = '#006859'
function label(text,x,top,size=10,bold=false,color=navy,width=510) {
  pdf.fillColor(color).font(bold?'Helvetica-Bold':'Helvetica').fontSize(size).text(text,x,top,{width})
}
function start(title,section) {
  pdf.addPage()
  label('EntityLens    /    TESTING REFERENCE',40,30,10,true,teal)
  label(title,40,56,21,true)
  label(section,40,88,10)
  label('Dataset checks only    /    Registration is not verified',40,806,9)
  label(String(++page).padStart(2,'0'),520,805,10,true,teal,40)
  y=115
}
function row(code,description,h=25,x=40,w=515,shade=true) {
  if (shade) pdf.rect(x,y,w,h).fill('#edf5f4')
  const wide = code.length>5 ? 169 : 57
  label(code,x+6,y+5,10,true,teal,wide-8)
  label(description,x+wide,y+5,10,false,navy,w-wide-5)
  y+=h
}
start('Test a batch','Up to '+formats.batchLimit+' unique IDs per batch. Separate IDs with commas or new lines.')
label('CIN   /   21 characters',40,y,14,true)
y+=28
for (const [i,[part,desc]] of [
  ['U','Listing status. L means listed and U means unlisted.'],
  ['72900','Industry. Use five digits. Pages 3 onward list known descriptions.'],
  ['MH','State or union territory. See page 2.'],
  ['2020','Incorporation year. Use '+minYear+' through the current year.'],
  ['PTC','Company type. See page 2.'],
  ['000123','Registration number. Use six digits from 000001 to 999999.']
].entries()) row(part,desc,26,40,515,i%2===0)
y+=17
label('LLPIN   /   7 or 8 characters',40,y,14,true)
label('Use three letters, an optional hyphen and four digits from 0001 to 9999.',40,y+24)
y+=66
label('Sample inputs and expected results',40,y,14,true)
y+=28
for (const [i,id] of ['U72900MH2020PTC000123','L62099DL2019PLC000456','AAA-1234','AAA1234','AAA-0000','U72900TS2020PTC000123','L17110MH1973PLC019786'].entries()) {
  const r=validateId(id)
  row(id,r.valid?'Valid'+(i===3?'   /   Duplicate of AAA-1234 when entered together':''):'Invalid   /   '+r.errors[0].message,32,40,515,i%2===0)
}
label('These examples test the format only. Missing or approximate industry descriptions produce notes, not validation errors. The industry tables use NIC 1998 and NIC 2008 from MoSPI with selected MSME corrections. Different editions may give different descriptions for the same code.',40,y+20,10)
start('Accepted codes','Use only the codes below. Alternative spellings are rejected.')
for (const [i,part] of [Object.entries(states).slice(0,19),Object.entries(states).slice(19)].entries()) {
  y=115
  for (const [j,[key,value]] of part.entries()) row(key,value,21,40+i*261,254,j%2===0)
}
y=526
label('Company types',40,y,13,true)
y+=22
for (const [j,[key,value]] of Object.entries(companyTypes).entries()) row(key,value,17,40,515,j%2===0)
label(Object.entries(alternatives).map(([a,b])=>a+' → '+b).join('      ').replaceAll('→','to')+'     /     Suggested corrections',40,y+14,10,true,teal)
let n=0
for (const code of codes) {
  const text = validateId('U'+code+'MH2020PTC000123').fields.industries.map(r=>r.edition+'   /   '+r.description).join('\n')
  const height = Math.ceil(pdf.font('Helvetica').fontSize(10).heightOfString(text,{width:453}))+11
  if (!n || y+height>788) start('Industry codes    /    '+code+' onward',codes.length+' distinct codes, sorted numerically. Each description starts with its NIC edition.')
  row(code,text,height,40,515,n++%2===0)
}
for (const type of ['Company','LLP']) {
  const group = snapshots.filter(r => r.entityType === type).sort((a,b)=>a.name.localeCompare(b.name))
  group.forEach((record,i) => {
    if (i%15 === 0) start(type+' records for testing','Select any registered name to open its public profile on ZaubaCorp.')
    row(record.identifier,record.name,33,40,515,i%2===0)
    pdf.link(208,y-33,347,33,record.sourceUrl)
    if (i%15 === 14 || i === group.length-1) {
      label('Reading the results',40,y+27,14,true)
      label('Matched means the identifier appears in this local snapshot. Valid IDs outside this list can return Not Found. Invalid IDs skip lookup. A match does not confirm current MCA registration or status.',40,y+57,11)
    }
  })
}
pdf.end()
