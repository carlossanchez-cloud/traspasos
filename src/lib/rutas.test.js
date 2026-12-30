import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lugarDesdeNominatim, sinRepetidos, estimarRuta, rutaEntre, formatoDuracion, formatoKm, ciudadesPorCercania, linkGoogleMaps } from './rutas.js'

const VILLAVICENCIO = { nombre: 'Villavicencio', region: 'Meta', lat: 4.142, lon: -73.6266 }
const BOGOTA = { lat: 4.6097, lon: -74.0817 }

test('lugarDesdeNominatim: nombre del municipio y departamento', () => {
  assert.deepEqual(
    lugarDesdeNominatim({ lat: '4.142', lon: '-73.626', name: 'Villavicencio', address: { city: 'Villavicencio', state: 'Meta' } }),
    { nombre: 'Villavicencio', region: 'Meta', lat: 4.142, lon: -73.626 },
  )
  assert.equal(lugarDesdeNominatim({ lat: '1', lon: '2', address: { village: 'Puerto Gaitán', state: 'Meta' } }).nombre, 'Puerto Gaitán')
  assert.equal(lugarDesdeNominatim({ lat: '1', lon: '2', display_name: 'Granada, Meta, Colombia' }).nombre, 'Granada')
})

test('sinRepetidos: el mismo pueblo una vez, pueblos homónimos de otro departamento sí', () => {
  const l = sinRepetidos([
    { nombre: 'Granada', region: 'Meta', lat: 3.5, lon: -73.7 },
    { nombre: 'Granada', region: 'Meta', lat: 3.51, lon: -73.71 },
    { nombre: 'Granada', region: 'Antioquia', lat: 6.1, lon: -75.2 },
    { nombre: 'Malo', region: '', lat: NaN, lon: 1 },
  ])
  assert.deepEqual(l.map((x) => x.region), ['Meta', 'Antioquia'])
})

test('estimarRuta: más larga que la línea recta, con tiempo y línea entre los dos puntos', () => {
  const r = estimarRuta(VILLAVICENCIO, BOGOTA)
  assert.ok(r.recta > 60 && r.recta < 80, `recta ${r.recta}`)
  assert.ok(r.km > r.recta)
  assert.ok(r.minutos > 60 && r.minutos < 180)
  assert.equal(r.aproximada, true)
  assert.equal(r.linea.length, 2)
})

test('rutaEntre: usa la ruta del servicio (metros/segundos → km/min, [lon,lat] → [lat,lon])', async () => {
  const antes = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ code: 'Ok', routes: [{ distance: 118500, duration: 9000, geometry: { coordinates: [[-73.6, 4.1], [-74.0, 4.6]] } }] }) })
  try {
    const r = await rutaEntre(VILLAVICENCIO, BOGOTA)
    assert.equal(r.aproximada, false)
    assert.equal(r.km, 118.5)
    assert.equal(r.minutos, 150)
    assert.deepEqual(r.linea, [[4.1, -73.6], [4.6, -74.0]])
  } finally { globalThis.fetch = antes }
})

test('rutaEntre: si ningún servicio responde, devuelve la estimación', async () => {
  const antes = globalThis.fetch
  let llamadas = 0
  globalThis.fetch = async () => { llamadas++; throw new Error('sin red') }
  try {
    const r = await rutaEntre(VILLAVICENCIO, BOGOTA)
    assert.equal(r.aproximada, true)
    assert.equal(llamadas, 2)
  } finally { globalThis.fetch = antes }
})

test('formatoDuracion y formatoKm', () => {
  assert.equal(formatoDuracion(45.2), '45 min')
  assert.equal(formatoDuracion(150), '2 h 30 min')
  assert.equal(formatoDuracion(120), '2 h')
  assert.equal(formatoDuracion(0.2), '1 min')
  assert.equal(formatoKm(1234.4), '1.234 km')
})

test('ciudadesPorCercania: de la más cercana a la más lejana; sin partida, en orden alfabético', () => {
  const ciudades = [
    { city: 'Medellín', coords: [6.2442, -75.5812] },
    { city: 'Bogotá', coords: [4.6097, -74.0817] },
    { city: 'Cali', coords: [3.4516, -76.532] },
  ]
  assert.deepEqual(ciudadesPorCercania(ciudades, VILLAVICENCIO).map((c) => c.city), ['Bogotá', 'Medellín', 'Cali'])
  assert.deepEqual(ciudadesPorCercania(ciudades, null).map((c) => c.city), ['Bogotá', 'Cali', 'Medellín'])
})

test('linkGoogleMaps: origen y destino', () => {
  assert.equal(linkGoogleMaps(VILLAVICENCIO, BOGOTA), 'https://www.google.com/maps/dir/?api=1&origin=4.142,-73.6266&destination=4.6097,-74.0817&travelmode=driving')
})
