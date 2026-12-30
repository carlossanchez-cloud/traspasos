import 'server-only'
import { pool } from '@/server/db'

// ¿La base responde y tiene las tablas? Para explicar en palabras qué falta en vez de mostrar un error técnico.
export async function problemaBase(): Promise<null | 'apagada' | 'sin_tablas'> {
  try {
    await pool.query('select 1 from usuarios limit 1')
    return null
  } catch (e: any) {
    const codigo = e?.code ?? e?.cause?.code
    if (codigo === '42P01') return 'sin_tablas'
    return 'apagada'
  }
}
