// Historial de informes de recobro (paso SQL 32): cada PDF que se descarga queda guardado en la tabla
// recobro_informes y en el bucket privado 'recobros'. Si un informe se corrige y se vuelve a descargar, se guarda
// como una versión nueva del mismo informe (mismo informe_id). Aquí van solo las funciones puras (las pruebas de
// Node las leen sin Supabase); las llamadas a la base están en pages/recobros/historialDatos.js.

// Errores que significan "todavía no se corrió el paso 32" (tabla o bucket que no existen).
export const FALTA_SQL_HISTORIAL = /recobro_informes|schema cache|does not exist|bucket not found/i

const sinTildes = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Ruta del PDF en el bucket: {tipo}/{informe_id}/{fecha}_{placa}.pdf (solo caracteres seguros).
export function rutaPdf({ tipo, informeId, placa, fecha = new Date() }) {
  const sello = fecha.toISOString().replace(/[:.]/g, '-')
  const p = String(placa || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || 'SIN_PLACA'
  return `${tipo}/${informeId}/${sello}_${p}.pdf`
}

// Filas de la tabla → un grupo por informe, con sus versiones (la más reciente primero) y el N.º del informe
// (el de su primera versión). Los informes salen del más reciente al más antiguo.
export function agruparVersiones(filas) {
  const grupos = new Map()
  for (const f of filas || []) {
    if (!grupos.has(f.informe_id)) grupos.set(f.informe_id, [])
    grupos.get(f.informe_id).push(f)
  }
  return [...grupos.values()]
    .map((vs) => {
      const asc = [...vs].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
      const versiones = asc.map((v, i) => ({ ...v, version: i + 1 })).reverse()
      return { id: asc[0].informe_id, numero: asc[0].numero, ultima: versiones[0], versiones }
    })
    .sort((a, b) => String(b.ultima.created_at).localeCompare(String(a.ultima.created_at)))
}

// Búsqueda por placa, cliente, proveedor, N.º o persona; `correo` deja solo los informes de esa persona.
export function filtrarHistorial(grupos, texto = '', correo = '') {
  const q = sinTildes(texto).trim()
  return grupos.filter((g) => {
    if (correo && !g.versiones.some((v) => sinTildes(v.creado_por_email) === sinTildes(correo))) return false
    if (!q) return true
    const u = g.ultima
    const campos = [u.placa, u.cliente, u.proveedor, u.creado_por_nombre, u.creado_por_email, ...g.versiones.map((v) => v.numero)]
    return campos.some((c) => sinTildes(c).includes(q))
  })
}

// Cuántos informes (no versiones) hay en una lista de filas.
export const contarInformes = (filas) => new Set((filas || []).map((f) => f.informe_id)).size

const FORMATO_FECHA = new Intl.DateTimeFormat('es-CO', { day: '2-digit', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })
export const fechaHora = (iso) => (iso ? FORMATO_FECHA.format(new Date(iso)) : '')

// Resumen del borrador guardado en el navegador (para "Tienes un informe sin terminar"), o null si está vacío.
export function resumenBorrador(b) {
  if (!b || !Array.isArray(b.lineas)) return null
  const lineas = b.lineas.filter((l) => String(l.descripcion || '').trim() || Number(String(l.precio || '0').replace(/\D/g, ''))).length
  const placa = String(b.placa || '').trim()
  return lineas || placa || String(b.cliente || '').trim() ? { placa, lineas } : null
}
