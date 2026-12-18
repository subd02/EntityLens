import nic98 from './data/nic1998.json' with { type: 'json' }
import nic08 from './data/nic2008.json' with { type: 'json' }

export const listings = Object.freeze({ L: 'Listed', U: 'Unlisted' })
export const companyTypes = Object.freeze({
  PTC: 'Private limited company', PLC: 'Public limited company', OPC: 'One person company',
  GOI: 'Union government company', SGC: 'State government company',
  NPL: 'Not-for-profit company', FLC: 'Foreign public limited company incorporated in India',
  FTC: 'Foreign private limited company incorporated in India',
  GAP: 'Guarantee and association (public)', GAT: 'Guarantee and association (private)',
  ULL: 'Unlimited liability (public)', ULT: 'Unlimited liability (private)'
})

export const states = Object.freeze({
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh', CT: 'Chhattisgarh',
  DD: 'Daman and Diu', DL: 'Delhi', DN: 'Dadra and Nagar Haveli and Daman and Diu',
  GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh', JK: 'Jammu and Kashmir',
  JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala', LH: 'Ladakh', LD: 'Lakshadweep',
  MP: 'Madhya Pradesh', MH: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya',
  MZ: 'Mizoram', NL: 'Nagaland', OR: 'Odisha', PB: 'Punjab', PY: 'Puducherry',
  RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TG: 'Telangana', TR: 'Tripura',
  UP: 'Uttar Pradesh', UR: 'Uttarakhand', WB: 'West Bengal'
})

// PDF alternatives are display hints only, never silently rewrite an identifier.
export const alternatives = Object.freeze({ OD: 'OR', TS: 'TG', UT: 'UR', UK: 'UR' })
export function lookupState(code) {
  if (typeof code !== 'string') return null
  if (Object.hasOwn(states, code)) return { name: states[code], alternative: false }
  if (Object.hasOwn(alternatives, code)) return { name: states[alternatives[code]], alternative: true }
  return null
}

export const formats = Object.freeze({
  batchLimit: 500,
  cinLength: 21,
  llpinLengths: Object.freeze([7, 8]),
  llpinPattern: /^[A-Z]{3}-?[0-9]{4}$/,
  cinSegments: Object.freeze([
    ['listing', 1, /^[LU]$/],
    ['industry', 5, /^[0-9]{5}$/],
    ['state', 2, /^[A-Z]{2}$/],
    ['year', 4, /^[0-9]{4}$/],
    ['companyType', 3, /^[A-Z]{3}$/],
    ['serial', 6, /^[0-9]{6}$/]
  ].map(Object.freeze))
})

export const editions = Object.freeze({ 1998: Object.freeze(nic98), 2008: Object.freeze(nic08) })

// Incorporation year alone cannot identify the classification edition.
export function lookupIndustry(code) {
  if (typeof code !== 'string' || !/^[0-9]{5}$/.test(code)) return []
  const matches = []
  for (const [edition, table] of Object.entries(editions)) {
    if (Object.hasOwn(table, code)) matches.push({ edition, description: table[code], level: 'subclass' })
  }
  if (!matches.length && code === '17110') {
    matches.push({ edition: '1998', level: 'class', description: 'Textile fibre preparation, spinning and weaving (1711)' })
  }
  return matches
}

