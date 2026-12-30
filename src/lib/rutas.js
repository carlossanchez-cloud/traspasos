// Buscar ciudades o pueblos de Colombia y calcular la distancia y el tiempo por carretera entre dos puntos.
// Usa los servicios gratuitos de OpenStreetMap (los mismos del mapa): Nominatim para buscar y OSRM para la ruta.
// Si el servicio de rutas no responde, se estima con la distancia en línea recta.

import { distanceKm } from './cityCoords.js'

const NOMINATIM = 'https://nominatim.openstreetmap.org/search'
const RUTEADORES = [
  'https://routing.openstreetmap.de/routed-car/route/v1/driving/',
  'https://router.project-osrm.org/route/v1/driving/',
]

// Por carretera en Colombia se recorre más o menos 1,35 veces la línea recta, a unos 45 km/h de promedio.
const FACTOR_CARRETERA = 1.35
const KMH_PROMEDIO = 45

async function pedir(url, ms = 9000) {
  const control = new AbortController()
  const t = setTimeout(() => control.abort(), ms)
  try {
    const r = await fetch(url, { signal: control.signal, headers: { Accept: 'application/json' } })
    if (!r.ok) throw new Error(`HTTP ${r.status}`)
    return await r.json()
  } finally {
    clearTimeout(t)
  }
}

// Un resultado de Nominatim → { nombre, region, lat, lon }.
export function lugarDesdeNominatim(r) {
  const a = r.address || {}
  return {
    nombre: a.city || a.town || a.village || a.municipality || a.hamlet || a.suburb || r.name || String(r.display_name || '').split(',')[0],
    region: a.state || a.county || '',
    lat: Number(r.lat),
    lon: Number(r.lon),
  }
}

// Sin repetidos (el mismo pueblo sale como nodo y como límite municipal).
export function sinRepetidos(lugares) {
  const vistos = new Set()
  return lugares.filter((l) => {
    const k = `${l.nombre}|${l.region}`.toLowerCase()
    if (vistos.has(k) || !Number.isFinite(l.lat) || !Number.isFinite(l.lon)) return false
    vistos.add(k)
    return true
  })
}

export async function buscarLugares(texto) {
  const q = texto.trim()
  if (!q) return []
  const params = new URLSearchParams({ q, format: 'jsonv2', countrycodes: 'co', addressdetails: '1', limit: '8', 'accept-language': 'es', featureType: 'settlement' })
  const datos = await pedir(`${NOMINATIM}?${params}`)
  return sinRepetidos((datos || []).map(lugarDesdeNominatim))
}

export function estimarRuta(a, b) {
  const recta = distanceKm([a.lat, a.lon], [b.lat, b.lon])
  const km = recta * FACTOR_CARRETERA
  return { km, minutos: (km / KMH_PROMEDIO) * 60, recta, linea: [[a.lat, a.lon], [b.lat, b.lon]], aproximada: true }
}

// Ruta por carretera de a hasta b. Nunca falla: si no hay servicio, devuelve la estimación (aproximada: true).
export async function rutaEntre(a, b) {
  const recta = distanceKm([a.lat, a.lon], [b.lat, b.lon])
  for (const base of RUTEADORES) {
    try {
      const d = await pedir(`${base}${a.lon},${a.lat};${b.lon},${b.lat}?overview=full&geometries=geojson`)
      const r = d?.routes?.[0]
      if (d?.code !== 'Ok' || !r) continue
      return { km: r.distance / 1000, minutos: r.duration / 60, recta, linea: r.geometry.coordinates.map(([lon, lat]) => [lat, lon]), aproximada: false }
    } catch {
      // sigue con el siguiente servicio
    }
  }
  return estimarRuta(a, b)
}

export function formatoDuracion(minutos) {
  const m = Math.max(1, Math.round(minutos))
  const h = Math.floor(m / 60)
  const resto = m % 60
  if (!h) return `${m} min`
  return resto ? `${h} h ${resto} min` : `${h} h`
}

export const formatoKm = (km) => `${Math.round(km).toLocaleString('es-CO')} km`

// Ciudades con vehículos ordenadas de la más cercana a la más lejana del punto de partida.
export function ciudadesPorCercania(ciudades, partida) {
  if (!partida) return [...ciudades].sort((x, y) => x.city.localeCompare(y.city, 'es'))
  return ciudades
    .map((c) => ({ ...c, recta: c.coords ? distanceKm([partida.lat, partida.lon], c.coords) : Infinity }))
    .sort((x, y) => x.recta - y.recta)
}

export const linkGoogleMaps = (a, b) =>
  `https://www.google.com/maps/dir/?api=1&origin=${a.lat},${a.lon}&destination=${b.lat},${b.lon}&travelmode=driving`
