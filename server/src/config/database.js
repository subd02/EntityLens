import mongoose from 'mongoose'

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/entitylens'
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
}

export async function pingDatabase() {
  if (mongoose.connection.readyState !== 1) throw new Error('Disconnected')
  await mongoose.connection.db.command({ ping: 1 }, { timeoutMS: 2000 })
}

export const disconnectDatabase = () => mongoose.disconnect()
