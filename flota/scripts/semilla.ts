// Datos iniciales para desarrollo: ciudades, los 24 vehiculos reales del prototipo y usuarios de prueba.
// Solo carga si la base esta vacia. Uso: npm run db:seed
import { readFileSync } from 'node:fs'
import { Pool } from 'pg'

const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://flota:flota@localhost:5432/flota' })
const { rows } = await pool.query('select count(*)::int as n from vehiculos')
if (rows[0].n > 0) {
  console.log('La base ya tiene vehiculos: no se carga nada.')
} else {
  await pool.query(`insert into ciudades (nombre) values ('Bogotá'), ('Medellín'), ('Cali'), ('Barranquilla'), ('Bucaramanga'),
    ('Valledupar'), ('Monteria'), ('Sincelejo'), ('Santa marta'), ('Cartagena'), ('Pereira') on conflict do nothing`)
  await pool.query(readFileSync(new URL('./datos/vehiculos.sql', import.meta.url), 'utf8'))
  await pool.query(`insert into usuarios (email, nombre, rol) values
    ('alejandro.duenas@rentandes.com', 'Alejandro Dueñas', 'admin'),
    ('gestor.prueba@rentandes.com', 'Gestor de prueba', 'gestor'),
    ('lector.prueba@rentandes.com', 'Lector de prueba', 'lector') on conflict do nothing`)
  console.log('Semilla cargada: ciudades, 24 vehiculos y 3 usuarios de prueba.')
}
await pool.end()
