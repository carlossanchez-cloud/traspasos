import { agruparActas } from './ciclosActas.js'
import { conResumen, emptyChecklist } from './actaChecklist.js'

// Herramienta de datos de prueba (Administrador): termina lo que quedó a medias, como si el cliente hubiera
// firmado, para que ningún vehículo quede "En proceso" y todos los flujos se puedan seguir de punta a punta.
// Usa lo mismo que la app (guardar actas, la firma del cliente por enlace y la revisión de la recepción), así que
// no necesita cambios en la base de datos y la base vuelve a validar cada paso. No borra ni elimina nada.

export const NOMBRE_FIRMA = 'Firma automática (datos de prueba)'
const NOTA = 'creada automáticamente para completar el proceso (datos de prueba, sin fotos).'

// Qué falta, sin cambiar nada. `actas`: las no eliminadas.
//   crearEntrega: En proceso de entrega o Asignados sin acta de entrega abierta (sin ella no se les puede hacer el
//                 recibido). No se cuentan los que ya tienen un recibido sin firmar: van de vuelta.
//   crearRecibido: Disponibles, en Taller o devueltos con una entrega sin cerrar (bloquearía su siguiente entrega).
//   sinFirma: actas que esperan la firma del cliente.
//   aAsignado: En proceso de entrega (quedan Asignados al firmar su entrega).
//   aDisponible: En proceso de recepción y Asignados con un recibido sin firmar (terminan la devolución).
export function planCompletar(vehiculos, actas) {
  const { ciclos } = agruparActas(actas)
  const abierta = (placa) => ciclos.find((c) => c.entrega.placa === placa && !c.recibido)?.entrega || null
  const recibidoSinFirma = (placa) => actas.some((a) => a.tipo === 'Recibido' && a.placa === placa && !a.bloqueada)
  const plan = {
    crearEntrega: vehiculos.filter((v) => ['En proceso de entrega', 'Asignado'].includes(v.estado) && !abierta(v.placa) && !recibidoSinFirma(v.placa)),
    crearRecibido: vehiculos.filter((v) => ['Disponible', 'Taller', 'En proceso de recepción'].includes(v.estado) && abierta(v.placa))
      .map((v) => ({ vehiculo: v, entrega: abierta(v.placa) })),
    sinFirma: actas.filter((a) => !a.bloqueada),
    aAsignado: vehiculos.filter((v) => v.estado === 'En proceso de entrega'),
    aDisponible: vehiculos.filter((v) => v.estado === 'En proceso de recepción' || (v.estado === 'Asignado' && recibidoSinFirma(v.placa))),
  }
  plan.total = plan.crearEntrega.length + plan.crearRecibido.length + plan.sinFirma.length + plan.aAsignado.length + plan.aDisponible.length
  return plan
}

// Entregas primero: al firmar la entrega el vehículo pasa a Asignado y solo entonces su recibido lo devuelve.
export const ordenFirmas = (actas) => [...actas].sort((a, b) => (a.tipo === b.tipo ? 0 : a.tipo === 'Entrega' ? -1 : 1))

const combustible = (n) => (['Lleno', '3/4', '1/2', '1/4', 'Reserva'].includes(n) ? n : '1/2')
const hoy = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

export async function cargarDatos(supabase) {
  const [{ data: v, error: ev }, { data: a, error: ea }] = await Promise.all([
    supabase.from('vehicles').select('*').order('placa'),
    supabase.from('actas').select('*').order('created_at', { ascending: true }).limit(1000),
  ])
  if (ev || ea) throw new Error((ev || ea).message)
  return { vehiculos: v || [], actas: (a || []).filter((x) => !x.eliminada_en) }
}

// Firma "a mano" generada en el navegador, para que el acta firmada muestre una firma.
function firmaPng() {
  const c = document.createElement('canvas')
  c.width = 420; c.height = 120
  const g = c.getContext('2d')
  g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height)
  g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.lineCap = 'round'
  g.beginPath(); g.moveTo(30, 80)
  for (let x = 30; x <= 300; x += 6) g.lineTo(x, 70 + Math.sin(x / 11) * 18 - (x % 40 < 6 ? 14 : 0))
  g.stroke()
  g.fillStyle = '#475569'; g.font = 'italic 16px sans-serif'; g.fillText('Firma automática (prueba)', 30, 110)
  return new Promise((r) => c.toBlob(r, 'image/png'))
}

// Hace todo el plan. `avance(texto)` cuenta en qué va. Si un paso falla, sigue con los demás y lo reporta.
// Da hasta tres vueltas: lo que un paso destraba (por ejemplo, una recepción aceptada que deja ver una entrega suelta)
// se completa en la siguiente.
export async function completarProcesos(supabase, avance = () => {}) {
  const errores = []
  const hecho = { entregasCreadas: 0, recibidosCreados: 0, firmadas: 0, recepcionesAceptadas: 0 }
  let plan = null
  let datos = await cargarDatos(supabase)
  for (let vuelta = 0; vuelta < 3; vuelta++) {
    const p = planCompletar(datos.vehiculos, datos.actas)
    plan = plan || p
    if (!p.total) break
    await unaVuelta(supabase, p, hecho, errores, avance)
    datos = await cargarDatos(supabase)
  }
  const flota = {}
  for (const v of datos.vehiculos) flota[v.estado] = (flota[v.estado] || 0) + 1
  const pendiente = planCompletar(datos.vehiculos, datos.actas).total
  if (pendiente && !errores.length) errores.push(`Quedaron ${pendiente} cosa(s) sin completar: vuelve a revisar.`)
  return { plan, hecho, flota, errores }
}

async function unaVuelta(supabase, plan, hecho, errores, avance) {
  // Checklist del estado actual de cada vehículo (paso 31), o todo en Bueno.
  const estados = {}
  if (plan.crearEntrega.length) {
    const { data } = await supabase.from('vehiculo_estados').select('placa, checklist, created_at').order('created_at', { ascending: false })
    for (const e of data || []) if (!estados[e.placa]) estados[e.placa] = e.checklist
  }

  const porFirmar = [...plan.sinFirma]
  const insertar = async (fila, placa) => {
    let { data, error } = await supabase.from('actas').insert(fila).select().single()
    if (error && fila.acta_entrega_id && /acta_entrega_id/.test(error.message)) {
      const { acta_entrega_id: _, ...sinColumna } = fila
      ;({ data, error } = await supabase.from('actas').insert(sinColumna).select().single())
    }
    if (error) { errores.push(`${placa}: ${error.message}`); return null }
    porFirmar.push(data)
    return data
  }

  for (const [i, v] of plan.crearEntrega.entries()) {
    avance(`Creando actas de entrega (${i + 1} de ${plan.crearEntrega.length})...`)
    const ok = await insertar({
      tipo: 'Entrega', placa: v.placa, fecha: v.fecha_inicio || hoy(), cliente: v.cliente || 'Cliente (automático)',
      conductor: 'Conductor (automático)', kilometraje: v.km_actual ?? null, nivel_combustible: combustible(v.nivel_combustible),
      checklist: estados[v.placa] || conResumen(emptyChecklist()), observaciones: `Acta de entrega ${NOTA}`, fotos_urls: [],
    }, v.placa)
    if (ok) hecho.entregasCreadas++
  }
  for (const [i, { vehiculo: v, entrega: e }] of plan.crearRecibido.entries()) {
    avance(`Cerrando entregas pendientes (${i + 1} de ${plan.crearRecibido.length})...`)
    const ok = await insertar({
      tipo: 'Recibido', placa: v.placa, fecha: hoy(), cliente: e.cliente, conductor: e.conductor,
      kilometraje: v.km_actual ?? null, nivel_combustible: combustible(v.nivel_combustible),
      checklist: { ...(e.checklist || conResumen(emptyChecklist())), acta_entrega_id: e.id },
      observaciones: `Acta de recibido ${NOTA}`, fotos_urls: [], acta_entrega_id: e.id,
    }, v.placa)
    if (ok) hecho.recibidosCreados++
  }

  // Firma del cliente, por el mismo camino del enlace: la firma en publicas/{acta}/ y submit_acta_publica.
  const firmas = ordenFirmas(porFirmar)
  const png = firmas.length ? await firmaPng() : null
  for (const [i, a] of firmas.entries()) {
    avance(`Firmando actas como el cliente (${i + 1} de ${firmas.length})...`)
    const ruta = `publicas/${a.id}/firma-automatica.png`
    // Sin upsert (pediría permiso de actualizar en storage): si ya estaba de un intento anterior, sirve igual.
    const { error: eSubir } = await supabase.storage.from('actas').upload(ruta, png, { contentType: 'image/png' })
    if (eSubir && !/exist|duplicate/i.test(eSubir.message)) { errores.push(`${a.placa}: no se pudo subir la firma (${eSubir.message})`); continue }
    const { error } = await supabase.rpc('submit_acta_publica', {
      p_token: a.id, p_nombre_cliente: NOMBRE_FIRMA, p_observaciones_cliente: null, p_fotos_urls_cliente: [], p_firma_url: ruta,
    })
    if (error) errores.push(`${a.placa}: ${error.message}`)
    else hecho.firmadas++
  }

  // Con las firmas, la base movió los estados. Lo que quedó en recepción se acepta; lo que siga en entrega (firmada
  // antes de que existiera ese paso) queda Asignado.
  avance('Terminando recepciones y entregas...')
  const { vehiculos: ahora } = await cargarDatos(supabase)
  for (const v of ahora.filter((x) => x.estado === 'En proceso de recepción')) {
    const { error } = await supabase.rpc('revisar_recepcion', { p_placa: v.placa, p_destino: 'Disponible', p_nota: 'Aceptada automáticamente (datos de prueba).' })
    if (error) errores.push(`${v.placa}: ${error.message}`)
    else hecho.recepcionesAceptadas++
  }
  for (const v of ahora.filter((x) => x.estado === 'En proceso de entrega')) {
    const { error } = await supabase.from('vehicles').update({ estado: 'Asignado' }).eq('placa', v.placa).eq('estado', 'En proceso de entrega')
    if (error) errores.push(`${v.placa}: ${error.message}`)
  }
}
