// Datos iniciales para desarrollo (ver src/server/db/sembrar.ts). Uso: npm run db:seed
import { Pool } from 'pg'
import { sembrarSiVacia } from '../src/server/db/sembrar'

const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://flota:flota@localhost:5432/flota' })
console.log(await sembrarSiVacia(pool) ? 'Semilla cargada: ciudades, 24 vehiculos y 3 usuarios de prueba.' : 'La base ya tiene vehiculos: no se carga nada.')
await pool.end()
