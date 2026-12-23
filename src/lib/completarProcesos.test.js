import { test } from 'node:test'
import assert from 'node:assert/strict'
import { planCompletar, ordenFirmas } from './completarProcesos.js'

const acta = (id, tipo, placa, extra = {}) => ({ id, tipo, placa, created_at: `2026-12-0${id.length}`, bloqueada: true, ...extra })

test('planCompletar: arma lo que falta para que nada quede a medias', () => {
  const vehiculos = [
    { placa: 'A', estado: 'En proceso de entrega' }, // entrega sin firmar → se firma, queda Asignado
    { placa: 'B', estado: 'En proceso de entrega' }, // sin acta → se crea
    { placa: 'C', estado: 'Asignado' }, // con entrega firmada → nada
    { placa: 'D', estado: 'Asignado' }, // sin acta (cargado antes de la app) → se crea
    { placa: 'E', estado: 'Asignado' }, // recibido sin firmar → se firma y vuelve
    { placa: 'F', estado: 'En proceso de recepción' },
    { placa: 'G', estado: 'Disponible' }, // entrega suelta abierta → recibido automático
    { placa: 'H', estado: 'Taller' },
  ]
  const actas = [
    acta('a1', 'Entrega', 'A', { bloqueada: false }),
    acta('c1', 'Entrega', 'C'),
    acta('e1', 'Entrega', 'E'), acta('e2', 'Recibido', 'E', { bloqueada: false, acta_entrega_id: 'e1' }),
    acta('f1', 'Entrega', 'F'), acta('f2', 'Recibido', 'F', { acta_entrega_id: 'f1' }),
    acta('g1', 'Entrega', 'G', { bloqueada: false }),
  ]
  const p = planCompletar(vehiculos, actas)
  assert.deepEqual(p.crearEntrega.map((v) => v.placa), ['B', 'D'])
  assert.deepEqual(p.crearRecibido.map((x) => [x.vehiculo.placa, x.entrega.id]), [['G', 'g1']])
  assert.deepEqual(p.sinFirma.map((a) => a.id), ['a1', 'e2', 'g1'])
  assert.deepEqual(p.aAsignado.map((v) => v.placa), ['A', 'B'])
  assert.deepEqual(p.aDisponible.map((v) => v.placa), ['E', 'F'])
  assert.equal(p.total, 2 + 1 + 3 + 2 + 2)
})

test('planCompletar: devuelto con otra entrega suelta → también se cierra', () => {
  const p = planCompletar([{ placa: 'F', estado: 'En proceso de recepción' }], [
    acta('f1', 'Entrega', 'F'), acta('f2', 'Recibido', 'F', { acta_entrega_id: 'f1' }), acta('f3', 'Entrega', 'F', { bloqueada: false }),
  ])
  assert.deepEqual(p.crearRecibido.map((x) => x.entrega.id), ['f3'])
  assert.deepEqual(p.aDisponible.map((v) => v.placa), ['F'])
})

test('planCompletar: sin nada pendiente, total 0', () => {
  const p = planCompletar([{ placa: 'C', estado: 'Asignado' }, { placa: 'X', estado: 'Disponible' }], [acta('c1', 'Entrega', 'C')])
  assert.equal(p.total, 0)
})

test('ordenFirmas: primero las entregas', () => {
  assert.deepEqual(ordenFirmas([acta('r', 'Recibido', 'A'), acta('e', 'Entrega', 'A'), acta('r2', 'Recibido', 'B')]).map((a) => a.id), ['e', 'r', 'r2'])
})
