import mongoose from 'mongoose'
import { validateId } from '@entitylens/shared'

const text = { type: String, required: true, trim: true }
const date = { ...text, match: /^\d{4}-\d{2}-\d{2}$/ }
const amount = { type: Number, min: 0, default: null }
const schema = new mongoose.Schema({
  identifier: { ...text, unique: true },
  entityType: { ...text, enum: ['Company', 'LLP'] },
  name: text,
  registrationDate: date,
  registeredOffice: text,
  registrar: text,
  status: text,
  authorizedCapitalInr: amount,
  paidUpCapitalInr: amount,
  contributionInr: amount,
  businessActivity: text,
  activitySource: { ...text, match: /^https:\/\// },
  sourceUrl: { ...text, match: /^https:\/\// },
  sourceAsOf: { ...date, required: false, default: null },
  retrievedOn: date
}, { strict: 'throw', versionKey: false, collection: 'public_entity_snapshots' })

schema.pre('validate', function () {
  if (!this.identifier) return
  const result = validateId(this.identifier)
  if (!result.valid || result.normalized !== this.identifier || result.entityType !== this.entityType) {
    this.invalidate('identifier','Expected a canonical identifier matching the entity type.')
  }
  if (this.entityType === 'LLP' && (this.authorizedCapitalInr != null || this.paidUpCapitalInr != null)) {
    this.invalidate('entityType','LLPs have contributions instead of share capital.')
  }
  if (this.entityType === 'Company' && this.contributionInr != null) {
    this.invalidate('contributionInr','Contribution is an LLP field.')
  }
})

export const Entity = mongoose.model('PublicEntity',schema)
