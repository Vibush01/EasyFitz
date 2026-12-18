import { prepareIdentity } from '../modules/identity/models.js'
import { provisionDemo } from './demo.js'
import mongoose from 'mongoose'
import type { MongoMemoryReplSet } from 'mongodb-memory-server-core'

export async function connectDatabase(uri?: string, demoDirectory?: string, withChat = false) {
  let replica: MongoMemoryReplSet | undefined
  const connection = mongoose.createConnection()

  async function close() {
    try {
      await connection.destroy()
    } finally {
      await replica?.stop()
    }
  }

  let models
  try {
    if (demoDirectory && uri) throw new Error('Cannot provision an external database.')
    if (!uri) {
      const { startReplica } = await import('./local-demo.js')
      replica = await startReplica()
      uri = replica.getUri('easyfittrack_demo')
    }
    await connection.openUri(uri, { serverSelectionTimeoutMS: 5000 })
    models = await prepareIdentity(connection)
    if (replica && demoDirectory) await provisionDemo(models, demoDirectory, withChat)
  } catch (error) {
    await close()
    throw error
  }

  async function ready() {
    if (connection.readyState !== 1 || !connection.db) return false
    const result = await connection.db.command({ ping: 1 }, { timeoutMS: 1500 })
    return result.ok === 1
  }

  return { connection, models, ready, close }
}
