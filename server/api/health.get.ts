import { sql } from 'drizzle-orm'
import { useDb } from '../db'

// Used by the Docker healthcheck, CI and Playwright's webServer.
export default defineEventHandler(async (event) => {
  try {
    await useDb().execute(sql`select 1`)
    return { status: 'ok', database: 'ok' }
  } catch {
    setResponseStatus(event, 503)
    return { status: 'error', database: 'unavailable' }
  }
})
