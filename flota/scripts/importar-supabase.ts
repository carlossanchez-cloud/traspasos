// Copia los datos de la app anterior (Supabase) a esta base. Se puede correr varias veces: lo que ya está no se
// duplica (on conflict do nothing).
//
//   SUPABASE_DB_URL="postgresql://postgres.xxxx:CLAVE@aws-0-....pooler.supabase.com:5432/postgres" \
//   SUPABASE_URL="https://xxxx.supabase.co" SUPABASE_SERVICE_KEY="..." \
//   npm run db:importar
//
// SUPABASE_DB_URL: Supabase → Project Settings → Database → Connection string (URI, modo "Session").
// SUPABASE_URL y SUPABASE_SERVICE_KEY (Project Settings → API → service_role): solo para bajar las fotos y firmas
// del bucket "actas"; sin ellas se copian solo los datos. Las fotos quedan en ARCHIVOS_DIR con la misma ruta.
// SUPABASE_SSL=0 solo para probar contra una base local sin SSL.
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import pg from 'pg'

// Fechas (date) como texto 'AAAA-MM-DD': sin esto pg las vuelve Date y pueden correrse un día por la zona horaria.
pg.types.setTypeParser(1082, (v) => v)

const origenUrl = process.env.SUPABASE_DB_URL
if (!origenUrl) {
  console.error('Falta SUPABASE_DB_URL (la cadena de conexión de la base de Supabase).')
  process.exit(1)
}
const origen = new pg.Pool({ connectionString: origenUrl, ssl: process.env.SUPABASE_SSL === "0" ? false : { rejectUnauthorized: false }, max: 2 })
const destino = new pg.Pool({ connectionString: process.env.DATABASE_URL ?? 'postgres://flota:flota@localhost:5432/flota', max: 2 })

type Col = { nombre: string; tipo: string }
const columnas = async (pool: pg.Pool, tabla: string): Promise<Col[]> =>
  (await pool.query(`select column_name as nombre, data_type as tipo from information_schema.columns where table_schema = 'public' and table_name = $1`, [tabla])).rows

// Tablas en orden (primero las que otras referencian). `renombrar`: columna de origen → columna de destino.
const TABLAS: { origen: string; destino: string; renombrar?: Record<string, string>; ajustar?: (f: any) => any; despues?: string[] }[] = [
  {
    origen: 'profiles', destino: 'usuarios', renombrar: { full_name: 'nombre', role: 'rol' },
    ajustar: (f) => ({ ...f, rol: ['admin', 'gestor', 'lector'].includes(f.rol) ? f.rol : 'lector' }),
  },
  { origen: 'ciudades', destino: 'ciudades' },
  { origen: 'vehicles', destino: 'vehiculos' },
  { origen: 'historial', destino: 'historial' },
  { origen: 'solicitudes', destino: 'solicitudes' },
  {
    // El vínculo recibido → entrega se pone al final, cuando ya están todas las actas.
    origen: 'actas', destino: 'actas', ajustar: (f) => ({ ...f, acta_entrega_id: null }),
    despues: [`select setval(pg_get_serial_sequence('actas', 'consecutivo'), coalesce((select max(consecutivo) from actas), 0) + 1, false)`],
  },
  { origen: 'vehiculo_estados', destino: 'vehiculo_estados' },
  { origen: 'inv_activos', destino: 'inv_activos' },
  { origen: 'inv_ingresos', destino: 'inv_ingresos' },
  { origen: 'inv_ofertas', destino: 'inv_ofertas' },
]

async function copiar(t: (typeof TABLAS)[number]) {
  const colsOrigen = await columnas(origen, t.origen)
  if (!colsOrigen.length) { console.log(`- ${t.origen}: no existe en Supabase, se salta.`); return }
  const colsDestino = new Map((await columnas(destino, t.destino)).map((c) => [c.nombre, c]))
  const mapa = colsOrigen.map((c) => [c.nombre, t.renombrar?.[c.nombre] ?? c.nombre] as const).filter(([, d]) => colsDestino.has(d))
  const ignoradas = colsOrigen.map((c) => c.nombre).filter((c) => !mapa.some(([o]) => o === c))
  const { rows } = await origen.query(`select * from public.${t.origen}`)
  const destCols = mapa.map(([, d]) => d)
  const sql = `insert into ${t.destino} (${destCols.map((c) => `"${c}"`).join(', ')}) values (${destCols.map((_, i) => `$${i + 1}`).join(', ')}) on conflict do nothing`
  let nuevas = 0
  const cli = await destino.connect()
  try {
    await cli.query('begin')
    // consecutivo es "identity": se respeta el número que traía cada acta.
    const sqlFinal = t.destino === 'actas' ? sql.replace(') values (', ') overriding system value values (') : sql
    for (const r of rows) {
      let fila: Record<string, any> = Object.fromEntries(mapa.map(([o, d]) => [d, r[o]]))
      if (t.ajustar) fila = t.ajustar(fila)
      const valores = destCols.map((c) => (colsDestino.get(c)!.tipo === 'jsonb' && fila[c] != null ? JSON.stringify(fila[c]) : fila[c]))
      nuevas += (await cli.query(sqlFinal, valores)).rowCount ?? 0
    }
    for (const q of t.despues ?? []) await cli.query(q)
    await cli.query('commit')
  } catch (e) {
    await cli.query('rollback')
    throw new Error(`Copiando ${t.origen}: ${(e as Error).message}`)
  } finally {
    cli.release()
  }
  console.log(`- ${t.origen} → ${t.destino}: ${rows.length} filas, ${nuevas} nuevas${ignoradas.length ? ` (columnas sin equivalente: ${ignoradas.join(', ')})` : ''}`)
}

async function vincularRecibidos() {
  const cols = await columnas(origen, 'actas')
  if (!cols.some((c) => c.nombre === 'acta_entrega_id')) return
  const { rows } = await origen.query(`select id, acta_entrega_id from public.actas where acta_entrega_id is not null`)
  for (const r of rows) await destino.query(`update actas set acta_entrega_id = $2 where id = $1 and acta_entrega_id is null`, [r.id, r.acta_entrega_id])
  console.log(`- actas: ${rows.length} recibidos vinculados a su entrega`)
}

async function bajarArchivos() {
  const url = process.env.SUPABASE_URL
  const clave = process.env.SUPABASE_SERVICE_KEY
  if (!url || !clave) { console.log('- archivos: sin SUPABASE_URL / SUPABASE_SERVICE_KEY, no se bajan las fotos.'); return }
  const dir = process.env.ARCHIVOS_DIR ?? './datos/archivos'
  const { rows } = await origen.query(`select name from storage.objects where bucket_id = 'actas' order by name`)
  let bajados = 0
  let fallidos = 0
  for (const { name } of rows as { name: string }[]) {
    if (name.includes('..')) continue
    const ruta = join(dir, name)
    if (await stat(ruta).then(() => true, () => false)) continue // ya estaba
    const res = await fetch(`${url}/storage/v1/object/actas/${name.split('/').map(encodeURIComponent).join('/')}`, { headers: { Authorization: `Bearer ${clave}`, apikey: clave } })
    if (!res.ok) { fallidos++; console.log(`  ! ${name}: ${res.status}`); continue }
    await mkdir(dirname(ruta), { recursive: true })
    await writeFile(ruta, Buffer.from(await res.arrayBuffer()))
    if (++bajados % 50 === 0) console.log(`  ${bajados} de ${rows.length}…`)
  }
  console.log(`- archivos: ${rows.length} en Supabase, ${bajados} bajados${fallidos ? `, ${fallidos} con error` : ''}`)
}

try {
  for (const t of TABLAS) await copiar(t)
  await vincularRecibidos()
  await bajarArchivos()
  console.log('Importación terminada.')
} catch (e) {
  console.error((e as Error).message)
  process.exitCode = 1
} finally {
  await origen.end()
  await destino.end()
}
