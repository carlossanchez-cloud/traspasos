// Aplica las migraciones de drizzle/ a la base (DATABASE_URL). Se corre al arrancar el contenedor.
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { Pool } from 'pg'

const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://flota:flota@localhost:5432/flota' })
await migrate(drizzle(pool), { migrationsFolder: './drizzle' })
await pool.end()
console.log('Migraciones aplicadas.')
