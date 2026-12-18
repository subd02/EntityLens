import { formats, listings, states, alternatives, companyTypes, lookupIndustry } from './reference.js'

export const minYear = 1858
export const normalize = input => {
  const code = input.trim().replace(/[a-z]/g, c => c.toUpperCase())
  return /^[A-Z]{3}\d{4}$/.test(code) ? code.slice(0,3)+'-'+code.slice(3) : code
}

function company(code, fail, warnings) {
  const fields = {}
  let offset = 0
  for (const [key, width, pattern] of formats.cinSegments) {
    const value = code.slice(offset, offset + width)
    offset += width
    fields[key] = value
    if (!pattern.test(value)) {
      fail(key, {
        listing: 'Expected L (listed) or U (unlisted).',
        industry: 'Industry must contain five digits.',
        state: 'State must contain two letters.',
        year: 'Year must contain four digits.',
        companyType: 'Company type must contain three letters.',
        serial: 'Registration number must contain six digits.'
      }[key])
      continue
    }
    if (key === 'industry') {
      fields.industries = lookupIndustry(value)
      if (!fields.industries.length) warnings.push('Industry '+value+' has no description in the reference tables.')
      else if (fields.industries[0].level === 'class') warnings.push('Industry '+value+' has only a broad class match.')
    }
    if (key === 'state' && !Object.hasOwn(states,value)) {
      const suggestion = alternatives[value]
      fail(key, suggestion ? 'Use '+suggestion+' instead of '+value+'.' : 'Unknown state code '+value+'.')
    }
    if (key === 'year') {
      const max = new Date().getFullYear()
      if (+value < minYear || +value > max) fail(key, 'Year must be between '+minYear+' and '+max+'.')
    }
    if (key === 'companyType' && !Object.hasOwn(companyTypes,value)) fail(key,'Unknown company type '+value+'.')
    if (key === 'serial' && value === '000000') fail(key,'Registration number cannot be 000000.')
  }
  return { ...fields, listingStatus: listings[fields.listing] ?? null,
    stateName: states[fields.state] ?? null, companyTypeName: companyTypes[fields.companyType] ?? null }
}

export function validateId(original) {
  const normalized = normalize(original)
  const errors = []
  const warnings = []
  const fail = (field,message) => errors.push({field,message})
  let entityType = 'Unknown'
  let fields = {}
  if (normalized.length === formats.cinLength) {
    entityType = 'Company'
    fields = company(normalized,fail,warnings)
  } else if (formats.llpinLengths.includes(normalized.length)) {
    entityType = 'LLP'
    const prefix = normalized.slice(0,3)
    const serial = normalized.slice(-4)
    if (!/^[A-Z]{3}$/.test(prefix)) fail('prefix','LLPIN must start with three letters.')
    if (normalized.length === 8 && normalized[3] !== '-') fail('separator','Expected a hyphen after the third letter.')
    if (!/^\d{4}$/.test(serial) || serial === '0000') fail('serial','LLPIN must end in four digits from 0001 to 9999.')
    fields = { prefix, serial }
  } else {
    fail('length','Expected 21 characters for CIN or 7–8 for LLPIN. Received '+normalized.length+'.')
  }
  return { original, normalized, entityType, valid: errors.length === 0, fields, errors, warnings }
}

export function analyzeBatch(input) {
  const unique = new Map()
  let duplicates = 0
  for (const item of Array.isArray(input) ? input : [input]) {
    if (typeof item !== 'string') throw new TypeError('Expected text IDs.')
    for (const original of item.split(/[,\r\n\t]/)) {
      const key = normalize(original)
      if (!key) continue
      if (unique.has(key)) duplicates++
      else unique.set(key,original)
    }
  }
  if (unique.size > formats.batchLimit || !unique.size) {
    throw new RangeError('Enter 1 to '+formats.batchLimit+' unique IDs. Received '+unique.size+'.')
  }
  return { duplicates, results: Array.from(unique.values(),validateId) }
}

