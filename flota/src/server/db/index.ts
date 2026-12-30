import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

// Una sola conexion por proceso (en desarrollo, Next recarga modulos: se guarda en globalThis).
const g = globalThis as unknown as { pool?: Pool }
const pool = g.pool ?? new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://flota:flota@localhost:5432/flota', max: 10 })
if (process.env.NODE_ENV !== 'production') g.pool = pool
// Si la base corta una conexión que estaba inactiva (reinicio, apagado), no tumbar el servidor: el pool abre otra.
if (!g.pool || g.pool === pool) pool.removeAllListeners('error').on('error', (e: any) => { if (e.code !== '57P01') console.warn('Base de datos: conexión cerrada', e.code ?? e.message) })

export const db = drizzle(pool, { schema })
export { pool }
export type DB = typeof db
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0]
export { schema }
