// Supabase simulado para probar la app sin red: tablas en memoria, filtros eq, insert/update y las RPC de los
// pasos SQL (con las mismas reglas que la base real), storage que acepta todo y devuelve una imagen.
import { readFileSync } from 'node:fs'

const dir = new URL('.', import.meta.url).pathname
const PNG = readFileSync(dir + 'foto.png')
let seq = 100
const id = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`
const now = () => new Date().toISOString()
const hoy = () => now().slice(0, 10)

export const USER = { id: 'u-admin', email: 'alejandro.duenas@rentandes.com', aud: 'authenticated', role: 'authenticated' }

export function nuevaDB() {
  const v = (placa, modelo, tipo, ciudad, estado, extra = {}) => ({ id: id(), placa, modelo, tipo_vehiculo: tipo, ciudad, estado, fecha_estado: '2026-11-01', km_actual: 30000, nivel_combustible: 'Lleno', soat: '2027-05-01', rtm: '2027-06-01', seguro_activo: true, aseguradora: 'Sura', km_ultimo_mto: 25000, frecuencia_mto: 10000, created_at: '2026-09-01T00:00:00Z', ...extra })
  return {
    profiles: [{ id: USER.id, email: USER.email, full_name: 'Alejo', role: 'admin' }, { id: 'u-g', email: 'gestor@rentandes.com', role: 'gestor' }],
    ciudades: ['Bogotá', 'Cali', 'Medellín', 'Pereira'].map((nombre) => ({ nombre })),
    vehicles: [
      v('LHV966', 'FORD ESCAPE HIBRIDA 2024', 'Automóvil', 'Bogotá', 'Disponible'),
      v('LQS688', 'VOLKSWAGEN AMAROK 2.0', 'Camioneta', 'Bogotá', 'Disponible'),
      v('LQT235', 'JAC T8 2023 MT 4X4', 'Pickup', 'Cali', 'Taller'),
      v('LUX232', 'CHEVROLET CAPTIVA TURBO', 'Camioneta', 'Medellín', 'Asignado', { cliente: 'Securitas', admin_flota: 'Laura', fecha_inicio: '2026-11-20', fecha_fin: '2026-12-20' }),
    ],
    solicitudes: [
      { id: id(), estado: 'Pendiente', tipo_vehiculo: 'Camioneta', ciudad: 'Bogotá', cliente_empresa: 'Bavaria', admin_flota: 'Laura Gómez', placa_contrato: 'JKT512', fecha_inicio: '2026-12-11', fecha_fin: '2026-12-20', observaciones: 'Platón descubierto', created_at: '2026-12-09T10:00:00Z' },
      { id: id(), estado: 'Pendiente', tipo_vehiculo: 'Pickup', ciudad: 'Pereira', cliente_empresa: 'Colgate', admin_flota: 'Andrés', placa_contrato: 'GHL220', fecha_inicio: '2026-12-12', fecha_fin: '2026-12-14', created_at: '2026-12-09T11:00:00Z' },
      { id: id(), estado: 'Pendiente', tipo_vehiculo: 'Automóvil', ciudad: 'Cali', cliente_empresa: 'Comapan', admin_flota: 'Camila', placa_contrato: 'FQR781', fecha_inicio: '2026-12-15', fecha_fin: '2026-12-15', created_at: '2026-12-09T12:00:00Z' },
    ],
    actas: [],
    historial: [{ id: id(), placa: 'LUX232', tipo: 'Asignado', cliente: 'Securitas', admin_flota: 'Laura', fecha_inicio: '2026-11-20', created_at: '2026-11-20T00:00:00Z' }],
    vehiculo_estados: [],
    recobro_informes: [],
    consecutivo: 0,
    numeroRecobro: 0,
    log: [],
  }
}

// ---- reglas de la base (pasos 21, 25, 27-31) ----
const err = (status, message) => ({ status, body: { message, code: 'P0001' } })
function rpc(db, name, a) {
  const sol = (i) => db.solicitudes.find((s) => s.id === i)
  const veh = (p) => db.vehicles.find((x) => x.placa === p)
  switch (name) {
    case 'resolve_solicitud': {
      const s = sol(a.p_solicitud_id); const v = veh(a.p_placa)
      if (!s || s.estado !== 'Pendiente') return err(400, 'Solicitud no existe o ya fue resuelta')
      if (!v || v.estado !== 'Disponible') return err(400, `El vehiculo ${a.p_placa} ya no esta disponible`)
      const copia = { ...v }
      Object.assign(v, { estado: 'En proceso de entrega', fecha_estado: hoy(), cliente: s.cliente_empresa, admin_flota: s.admin_flota, fecha_inicio: s.fecha_inicio, fecha_fin: s.fecha_fin, placa_sustituida: s.placa_contrato, novedades_asignacion: s.observaciones })
      Object.assign(s, { estado: 'Resuelta', vehiculo_asignado_placa: a.p_placa, resuelta_at: now(), vehiculo_al_asignar: copia })
      return { status: 200, body: null }
    }
    case 'resolve_solicitud_tercerizado': {
      const s = sol(a.p_solicitud_id)
      if (!a.p_proveedor?.trim() || !(a.p_tarifa_diaria > 0)) return err(400, 'Proveedor y tarifa obligatorios')
      if (!s || s.estado !== 'Pendiente') return err(400, 'Solicitud no existe o ya fue resuelta')
      Object.assign(s, { estado: 'Resuelta', tercerizado: true, proveedor_tercerizado: a.p_proveedor, tarifa_diaria_tercerizado: a.p_tarifa_diaria, resuelta_at: now() })
      return { status: 200, body: null }
    }
    case 'cancelar_solicitud': {
      const s = sol(a.p_solicitud_id)
      if (!a.p_motivo?.trim()) return err(400, 'Escribe el motivo de la cancelación')
      if (!s || s.estado !== 'Pendiente') return err(400, 'La solicitud no existe o ya no está pendiente')
      Object.assign(s, { estado: 'Cancelada', cancelada_at: now(), motivo_cancelacion: a.p_motivo })
      return { status: 200, body: null }
    }
    case 'eliminar_acta': {
      const x = db.actas.find((y) => y.id === a.p_acta_id)
      if (!x || x.eliminada_en) return err(400, 'El acta no existe o ya fue eliminada.')
      if (x.bloqueada) return err(400, 'El acta ya está firmada por el cliente: no se puede eliminar.')
      if (x.tipo === 'Entrega' && db.actas.some((r) => r.acta_entrega_id === x.id && !r.eliminada_en)) return err(400, 'Esta entrega ya tiene su acta de recibido')
      Object.assign(x, { eliminada_en: now(), eliminada_por_email: USER.email, motivo_eliminacion: a.p_motivo })
      return { status: 200, body: null }
    }
    case 'revisar_recepcion': {
      const v = veh(a.p_placa)
      if (!v || v.estado !== 'En proceso de recepción') return err(400, `El vehículo ${a.p_placa} no está en proceso de recepción`)
      if (a.p_destino === 'Taller' && !a.p_nota) return err(400, 'Describe la novedad')
      Object.assign(v, { estado: a.p_destino, fecha_estado: hoy(), cliente: null, admin_flota: null, fecha_inicio: null, fecha_fin: null, placa_sustituida: null })
      return { status: 200, body: null }
    }
    case 'submit_acta_publica': {
      const x = db.actas.find((y) => y.id === a.p_token)
      if (!a.p_nombre_cliente?.trim()) return err(400, 'El nombre del cliente es obligatorio')
      if (!a.p_firma_url?.startsWith(`publicas/${a.p_token}/`)) return err(400, 'Firma invalida para esta acta')
      if (!x || x.bloqueada || x.eliminada_en) return err(400, 'Acta no existe o ya fue firmada por el cliente')
      firmar(db, x, { nombre_cliente: a.p_nombre_cliente, firma_cliente_url: a.p_firma_url, fotos_urls_cliente: a.p_fotos_urls_cliente || [] })
      return { status: 200, body: null }
    }
    case 'set_user_role': {
      const p = db.profiles.find((x) => x.id === a.target_id); if (p) p.role = a.target_role
      return { status: 200, body: null }
    }
    default: return err(404, `Could not find the function public.${name} in the schema cache`)
  }
}

// Trigger del paso 21: consecutivo y ciclo entrega -> recibido.
function antesDeInsertarActa(db, row) {
  const abierta = db.actas.filter((e) => e.tipo === 'Entrega' && e.placa === row.placa && !e.eliminada_en
    && !db.actas.some((x) => x.acta_entrega_id === e.id && !x.eliminada_en))[0]
  if (row.tipo === 'Entrega' && abierta) return `La placa ${row.placa} tiene la entrega N.º ${abierta.consecutivo} sin acta de recibido`
  if (row.tipo === 'Recibido' && abierta && row.acta_entrega_id !== abierta.id) return `Este recibido debe cerrar la entrega N.º ${abierta.consecutivo}`
  row.consecutivo = ++db.consecutivo
  return null
}

// Firma del cliente desde el enlace (submit_acta_publica + trigger del paso 29).
export function firmaCliente(db, actaId) {
  const a = db.actas.find((x) => x.id === actaId)
  firmar(db, a, { nombre_cliente: 'Cliente Prueba', firma_cliente_url: `publicas/${a.id}/firma.png`, fotos_urls_cliente: [] })
}
function firmar(db, a, datos) {
  Object.assign(a, { bloqueada: true, ...datos })
  const v = db.vehicles.find((x) => x.placa === a.placa)
  if (a.tipo === 'Entrega' && v.estado === 'En proceso de entrega') Object.assign(v, { estado: 'Asignado', fecha_estado: hoy() })
  if (a.tipo === 'Recibido' && v.estado === 'Asignado') Object.assign(v, { estado: 'En proceso de recepción', fecha_estado: hoy(), km_actual: Math.max(v.km_actual, a.kilometraje || 0), nivel_combustible: a.nivel_combustible })
}

function filtrar(rows, params) {
  let out = rows
  for (const [k, val] of params) {
    if (['select', 'order', 'limit', 'offset', 'columns'].includes(k)) continue
    if (val.startsWith('eq.')) { const x = decodeURIComponent(val.slice(3)); out = out.filter((r) => String(r[k]) === x) }
  }
  const lim = params.get('limit'); if (lim) out = out.slice(0, Number(lim))
  return out
}

export async function instalar(page, db) {
  await page.addInitScript((u) => {
    const s = { access_token: 'x', refresh_token: 'y', token_type: 'bearer', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: u }
    localStorage.setItem('sb-mock-auth-token', JSON.stringify(s))
  }, USER)
  await page.route('http://mock.local/**', async (route) => {
    const req = route.request(); const url = new URL(req.url()); const m = req.method()
    const json = (status, body, headers = {}) => route.fulfill({ status, contentType: 'application/json', body: body === undefined ? '' : JSON.stringify(body), headers: { 'access-control-allow-origin': '*', ...headers } })
    db.log.push(`${m} ${url.pathname}${url.search}`)
    if (url.pathname.startsWith('/auth/')) return json(200, { user: USER })
    if (url.pathname === '/storage/v1/object/sign/actas') {
      const { paths = [] } = req.postDataJSON() || {}
      return json(200, paths.map((path) => ({ path, signedURL: '/object/sign/x.png?token=t', error: null })))
    }
    if (url.pathname.startsWith('/storage/v1/object/sign/') && m === 'POST') return json(200, { signedURL: '/object/sign/x.png?token=t' })
    if (url.pathname.startsWith('/storage/v1/object/')) {
      if (m === 'POST' || m === 'PUT') return json(200, { Key: url.pathname })
      return route.fulfill({ status: 200, contentType: 'image/png', body: PNG, headers: { 'access-control-allow-origin': '*' } })
    }
    if (url.pathname.startsWith('/rest/v1/rpc/')) {
      const r = rpc(db, url.pathname.split('/').pop(), req.postDataJSON() || {})
      return json(r.status, r.body)
    }
    const tabla = url.pathname.replace('/rest/v1/', '')
    if (!(tabla in db)) return json(404, { message: `relation "public.${tabla}" does not exist` })
    const objeto = (req.headers().accept || '').includes('vnd.pgrst.object')
    if (m === 'GET' || m === 'HEAD') {
      const rows = filtrar(db[tabla], url.searchParams)
      if (m === 'HEAD') return route.fulfill({ status: 200, body: '', headers: { 'content-range': `0-${rows.length}/${rows.length}`, 'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range' } })
      return objeto ? (rows[0] ? json(200, rows[0]) : json(406, { message: 'no rows' })) : json(200, rows)
    }
    if (m === 'POST') {
      const body = req.postDataJSON(); const filas = Array.isArray(body) ? body : [body]
      for (const f of filas) {
        Object.assign(f, { id: f.id || id(), created_at: now() })
        if (tabla === 'actas') { const e = antesDeInsertarActa(db, f); if (e) return json(400, { message: e }) }
        if (tabla === 'solicitudes') f.estado = 'Pendiente'
        if (tabla === 'recobro_informes') Object.assign(f, { numero: ++db.numeroRecobro, creado_por: USER.id })
        db[tabla].push(f)
      }
      return objeto ? json(201, filas[0]) : json(201, filas)
    }
    if (m === 'PATCH') {
      const rows = filtrar(db[tabla], url.searchParams); const body = req.postDataJSON()
      rows.forEach((r) => Object.assign(r, body))
      return objeto ? json(200, rows[0]) : json(200, rows)
    }
    return json(405, { message: 'no soportado' })
  })
}
