// Datos iniciales para desarrollo: ciudades, los 24 vehículos reales del prototipo y usuarios de prueba.
// Solo carga si la base no tiene vehículos. Lo usan `npm run db:seed` y el arranque de `npm run dev`.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

type ConQuery = { query: (sql: string) => Promise<{ rows: any[] }> }

export async function sembrarSiVacia(pool: ConQuery, carpeta = process.cwd()) {
  const { rows } = await pool.query('select count(*)::int as n from vehiculos')
  if (rows[0].n > 0) return false
  await pool.query(`insert into ciudades (nombre) values ('Bogotá'), ('Medellín'), ('Cali'), ('Barranquilla'), ('Bucaramanga'),
    ('Valledupar'), ('Monteria'), ('Sincelejo'), ('Santa marta'), ('Cartagena'), ('Pereira') on conflict do nothing`)
  await pool.query(readFileSync(join(/*turbopackIgnore: true*/ carpeta, 'scripts', 'datos', 'vehiculos.sql'), 'utf8'))
  await pool.query(`insert into usuarios (email, nombre, rol) values
    ('alejandro.duenas@rentandes.com', 'Alejandro Dueñas', 'admin'),
    ('gestor.prueba@rentandes.com', 'Gestor de prueba', 'gestor'),
    ('lector.prueba@rentandes.com', 'Lector de prueba', 'lector') on conflict do nothing`)
  return true
}
