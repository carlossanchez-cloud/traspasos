// Correr la app SIN Docker: enciende un PostgreSQL 16 que vive dentro de la carpeta datos/postgres (se descarga con
// npm install, no hay que instalar nada más) y arranca `next dev` conectado a él. Uso: npm run local
// Ctrl + C apaga las dos cosas. Los datos quedan guardados para la próxima vez.
import { existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { spawn } from 'node:child_process'
import EmbeddedPostgres from 'embedded-postgres'

const PUERTO = 5433 // distinto al de Docker (5432) para que no choquen si algún día usas los dos
const carpeta = join(process.cwd(), 'datos', 'postgres')
const pg = new EmbeddedPostgres({
  databaseDir: carpeta, port: PUERTO, user: 'flota', password: 'flota', persistent: true,
  onLog: () => {}, onError: (e) => console.error(String(e)),
})

const primeraVez = !existsSync(join(carpeta, 'PG_VERSION'))
if (primeraVez) { console.log('Preparando la base de datos por primera vez…'); await pg.initialise() }
try {
  await pg.start()
} catch (e) {
  console.error('\nNo se pudo encender la base de datos. Si ya hay otra ventana con "npm run local", ciérrala primero.\n')
  throw e
}
if (primeraVez) await pg.createDatabase('flota')
console.log(`Base de datos encendida (puerto ${PUERTO}).`)

const next = createRequire(import.meta.url).resolve('next/dist/bin/next')
const app = spawn(process.execPath, [next, 'dev', '-p', '3000'], {
  stdio: 'inherit',
  env: { ...process.env, DATABASE_URL: `postgres://flota:flota@localhost:${PUERTO}/flota` },
})

// Primero se apaga la app y, cuando terminó, la base (si fuera al revés, la app vería sus conexiones cortadas).
let saliendo = false
const apagarBase = async () => {
  await pg.stop().catch(() => {})
  console.log('App y base de datos apagadas.')
  process.exit(0)
}
const salir = () => {
  if (saliendo) return
  saliendo = true
  if (app.exitCode !== null || app.signalCode !== null) return void apagarBase()
  app.once('exit', apagarBase)
  app.kill('SIGINT')
  setTimeout(() => app.kill('SIGKILL'), 8000).unref()
}
process.on('SIGINT', salir)
process.on('SIGTERM', salir)
app.on('exit', () => salir())
