import { join } from 'node:path'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { db, pool } from '@/server/db'
import { sembrarSiVacia } from './sembrar'

export async function migrarAlIniciar() {
  await migrate(db, { migrationsFolder: join(process.cwd(), 'drizzle') })
  console.log('Migraciones aplicadas.')
}

// En `npm run dev`: deja la base lista sola (tablas al día y datos de prueba si está vacía). Si la base está
// apagada no detiene la app: la pantalla de entrada explica qué hacer.
export async function prepararBaseDesarrollo() {
  try {
    await migrarAlIniciar()
    if (await sembrarSiVacia(pool)) console.log('Datos de prueba cargados: ciudades, 24 vehículos y 3 usuarios.')
  } catch (e: any) {
    console.warn(`\n⚠  No se pudo preparar la base de datos (${e?.code ?? e?.cause?.code ?? e?.message}).\n   ¿Está abierto Docker Desktop? Corre: docker compose up -d db  y luego reinicia npm run dev.\n`)
  }
}
