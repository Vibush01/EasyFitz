import { MongoMemoryReplSet } from 'mongodb-memory-server-core'

export function startReplica() {
  return MongoMemoryReplSet.create({
    binary: { version: '8.2.11' },
    replSet: {
      count: 1,
      ip: '127.0.0.1',
      storageEngine: 'wiredTiger',
      // Let the API close its driver before replica.stop() terminates mongod.
      spawn: { detached: true },
    },
  })
}
