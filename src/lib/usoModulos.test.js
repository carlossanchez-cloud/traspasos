import { test } from 'node:test'
import assert from 'node:assert/strict'
import { moduloDeRuta, sumarUso, ordenarPorUso, acomodar, ORDEN_INICIAL } from './usoModulos.js'

const DIA = 24 * 3600 * 1000

test('moduloDeRuta reconoce las pantallas de cada módulo', () => {
  assert.equal(moduloDeRuta('/actas'), 'sustitutos')
  assert.equal(moduloDeRuta('/flota/abc'), 'sustitutos')
  assert.equal(moduloDeRuta('/inventario/tecnico'), 'inventario')
  assert.equal(moduloDeRuta('/gestion-flota/kpis'), 'gestion-flota')
  assert.equal(moduloDeRuta('/admin'), 'admin')
  assert.equal(moduloDeRuta('/'), null)
  assert.equal(moduloDeRuta('/actas-viejas'), null)
})

test('sin uso se respeta el orden inicial', () => {
  assert.deepEqual(ordenarPorUso([...ORDEN_INICIAL].reverse(), {}), ORDEN_INICIAL)
})

test('el más usado sube y lo de hace tiempo pierde peso', () => {
  const t0 = 1_000 * DIA
  let uso = {}
  for (let i = 0; i < 3; i++) uso = sumarUso(uso, 'recobros', t0)
  const delMismoDia = sumarUso(uso, 'inventario', t0)
  uso = sumarUso(uso, 'inventario', t0 + 60 * DIA)
  // 3 visitas a Recobros hace 60 días valen 3/16 de punto: Inventario (1 punto hoy) queda primero.
  assert.deepEqual(ordenarPorUso(['sustitutos', 'inventario', 'recobros'], uso, t0 + 60 * DIA), ['inventario', 'recobros', 'sustitutos'])
  // Si todo fue el mismo día, Recobros (3 visitas) va antes que Inventario (1).
  assert.equal(ordenarPorUso(['inventario', 'recobros'], delMismoDia, t0)[0], 'recobros')
})

test('acomodar: una grande y una pequeña por fila, alternando el lado', () => {
  const filas = acomodar(['a', 'b', 'c', 'd', 'e', 'f'])
  assert.deepEqual(filas.map((f) => f.map((x) => `${x.id}:${x.tamano}`)), [
    ['a:grande', 'd:pequena'],
    ['e:pequena', 'b:grande'],
    ['c:grande', 'f:pequena'],
  ])
  const impar = acomodar(['a', 'b', 'c', 'd', 'e'])
  assert.deepEqual(impar[2], [{ id: 'c', tamano: 'completa' }])
})
