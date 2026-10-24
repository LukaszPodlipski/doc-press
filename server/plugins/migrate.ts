import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { useDb } from '../db'

// Applies pending migrations on startup when NUXT_MIGRATE_ON_START=true (Docker Compose).
// In local development run `pnpm db:migrate` instead.
export default defineNitroPlugin(async () => {
  if (!useRuntimeConfig().migrateOnStart) return

  const migrationsFolder = resolve(process.cwd(), 'server/db/migrations')
  if (!existsSync(resolve(migrationsFolder, 'meta/_journal.json'))) {
    console.info('[db] no migrations to apply')
    return
  }

  await migrate(useDb(), { migrationsFolder })
  console.info('[db] migrations applied')
})
