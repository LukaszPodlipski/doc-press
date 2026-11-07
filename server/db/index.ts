import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

let client: ReturnType<typeof postgres> | undefined
let instance: ReturnType<typeof drizzle<typeof schema>> | undefined

export type Db = ReturnType<typeof useDb>
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0]

export function useDb() {
  if (!instance) {
    const { databaseUrl } = useRuntimeConfig()
    if (!databaseUrl) {
      throw new Error('NUXT_DATABASE_URL is not set')
    }
    client = postgres(databaseUrl)
    instance = drizzle(client, { schema, casing: 'snake_case' })
  }
  return instance
}

export async function closeDb() {
  await client?.end()
  client = undefined
  instance = undefined
}
