// Qué módulos usa más cada persona, para que el menú principal ponga esos en las tarjetas grandes.
// Se guarda en el navegador (localStorage). Cada vez que alguien entra a un módulo suma 1 punto; los puntos
// pierden la mitad de su valor cada 14 días, así el orden sigue lo que se usa ahora y no lo de hace meses.

const CLAVE = 'rentandes-uso-modulos'
const MEDIA_VIDA = 14 * 24 * 3600 * 1000
export const ORDEN_INICIAL = ['sustitutos', 'inventario', 'gestion-flota', 'operaciones', 'recobros', 'admin']

const SUSTITUTOS = ['/sustitutos', '/flota', '/mapa', '/solicitudes', '/asignaciones', '/actas', '/informes', '/gastos']

// A qué módulo pertenece una ruta (null = menú principal u otra pantalla).
export function moduloDeRuta(ruta) {
  const empieza = (base) => ruta === base || ruta.startsWith(base + '/')
  if (SUSTITUTOS.some(empieza)) return 'sustitutos'
  for (const id of ['inventario', 'gestion-flota', 'operaciones', 'recobros', 'admin']) if (empieza('/' + id)) return id
  return null
}

const valor = (u, ahora) => (u ? u.puntos * 0.5 ** ((ahora - u.ultimo) / MEDIA_VIDA) : 0)

// Suma una visita al módulo `id` sobre el registro `uso` (no lo modifica: devuelve uno nuevo).
export function sumarUso(uso, id, ahora = Date.now()) {
  return { ...uso, [id]: { puntos: valor(uso[id], ahora) + 1, ultimo: ahora } }
}

// Módulos de más a menos usado. Empates (p. ej. nadie ha usado nada aún): el orden inicial.
export function ordenarPorUso(ids, uso, ahora = Date.now()) {
  const pos = (id) => { const i = ORDEN_INICIAL.indexOf(id); return i < 0 ? 99 : i }
  return [...ids].sort((a, b) => valor(uso[b], ahora) - valor(uso[a], ahora) || pos(a) - pos(b))
}

// Reparte los módulos en filas de una tarjeta grande y una pequeña, alternando el lado de la grande.
// Los más usados van en las grandes, de arriba abajo; si sobra uno, ocupa la última fila completa.
export function acomodar(ids) {
  const grandes = ids.slice(0, Math.ceil(ids.length / 2))
  const pequenas = ids.slice(grandes.length)
  return grandes.map((g, i) => {
    const p = pequenas[i]
    if (!p) return [{ id: g, tamano: 'completa' }]
    const fila = [{ id: g, tamano: 'grande' }, { id: p, tamano: 'pequena' }]
    return i % 2 ? fila.reverse() : fila
  })
}

export function leerUso() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) || {} } catch { return {} }
}

// Se llama al cambiar de pantalla: cuenta solo cuando se entra a un módulo distinto del anterior.
let anterior = null
export function registrarRuta(ruta) {
  const id = moduloDeRuta(ruta)
  if (id && id !== anterior) {
    try { localStorage.setItem(CLAVE, JSON.stringify(sumarUso(leerUso(), id))) } catch { /* sin localStorage: no pasa nada */ }
  }
  anterior = id
}
