import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

// Una sola conexion por proceso (en desarrollo, Next recarga modulos: se guarda en globalThis).
const g = globalThis as unknown as { pool?: Pool }
const pool = g.pool ?? new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://flota:flota@localhost:5432/flota', max: 10 })
if (process.env.NODE_ENV !== 'production') g.pool = pool

export const db = drizzle(pool, { schema })
export { pool }
export type DB = typeof db
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0]
export { schema }
