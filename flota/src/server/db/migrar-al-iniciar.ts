import { join } from 'node:path'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { db } from '@/server/db'

export async function migrarAlIniciar() {
  await migrate(db, { migrationsFolder: join(process.cwd(), 'drizzle') })
  console.log('Migraciones aplicadas.')
}
