import { test } from 'node:test'
import assert from 'node:assert/strict'
import { numActa, agruparActas, entregaAbierta, puedeEliminarActa, actasDeAsignacion, actasIncompletas } from './ciclosActas.js'

const acta = (id, tipo, placa, created_at, extra = {}) => ({ id, tipo, placa, created_at, ...extra })

test('numActa: numero con 4 cifras, o "Sin N.º" si el acta aun no lo tiene', () => {
  assert.equal(numActa({ consecutivo: 7 }), 'N.º 0007')
  assert.equal(numActa({ consecutivo: 12345 }), 'N.º 12345')
  assert.equal(numActa({}), 'Sin N.º')
})

test('agruparActas: empareja cada recibido con su entrega y deja aparte los recibidos sin entrega', () => {
  const actas = [
    acta('e1', 'Entrega', 'AAA111', '2026-10-01'),
    acta('r1', 'Recibido', 'AAA111', '2026-10-05', { acta_entrega_id: 'e1' }),
    acta('e2', 'Entrega', 'BBB222', '2026-10-03'),
    acta('r0', 'Recibido', 'CCC333', '2026-09-30'),
  ]
  const { ciclos, sueltas } = agruparActas(actas)
  assert.deepEqual(ciclos.map((c) => [c.entrega.id, c.recibido?.id ?? null]), [['e2', null], ['e1', 'r1']])
  assert.deepEqual(sueltas.map((s) => s.id), ['r0'])
})

test('entregaAbierta: la entrega de la placa que aun no tiene recibido', () => {
  const actas = [
    acta('e1', 'Entrega', 'AAA111', '2026-10-01'),
    acta('r1', 'Recibido', 'AAA111', '2026-10-05', { acta_entrega_id: 'e1' }),
    acta('e3', 'Entrega', 'AAA111', '2026-10-10'),
  ]
  assert.equal(entregaAbierta(actas, 'AAA111').id, 'e3')
  assert.equal(entregaAbierta(actas, 'ZZZ999'), null)
  assert.equal(entregaAbierta(actas.slice(0, 2), 'AAA111'), null)
})

test('agruparActas: sin la columna (paso 21 sin correr) toma la entrega de checklist.acta_entrega_id', () => {
  const actas = [
    acta('e1', 'Entrega', 'AAA111', '2026-10-01'),
    acta('r1', 'Recibido', 'AAA111', '2026-10-05', { checklist: { acta_entrega_id: 'e1' } }),
  ]
  assert.equal(agruparActas(actas).ciclos[0].recibido.id, 'r1')
  assert.equal(entregaAbierta(actas, 'AAA111'), null)
})

test('puedeEliminarActa: solo actas sin firma del cliente, no eliminadas, y entregas sin su recibido', () => {
  const e1 = acta('e1', 'Entrega', 'AAA111', '2026-10-01')
  const r1 = acta('r1', 'Recibido', 'AAA111', '2026-10-05', { acta_entrega_id: 'e1' })
  const e2 = acta('e2', 'Entrega', 'BBB222', '2026-10-03')
  const activas = [e1, r1, e2]
  assert.equal(puedeEliminarActa(e1, activas), false) // ya tiene su recibido
  assert.equal(puedeEliminarActa(r1, activas), true)
  assert.equal(puedeEliminarActa(e2, activas), true)
  assert.equal(puedeEliminarActa({ ...e2, bloqueada: true }, activas), false)
  assert.equal(puedeEliminarActa({ ...e2, eliminada_en: '2026-10-28T10:00:00Z' }, activas), false)
})

test('actasDeAsignacion: entrega y recibido de la asignacion actual del vehiculo', () => {
  const v = { placa: 'AAA111', fecha_inicio: '2026-10-20', fecha_estado: '2026-10-20' }
  const viejaE = acta('e0', 'Entrega', 'AAA111', '2026-09-01', { fecha: '2026-09-01' })
  const viejaR = acta('r0', 'Recibido', 'AAA111', '2026-09-10', { fecha: '2026-09-10', acta_entrega_id: 'e0' })
  // Solo actas de una asignacion anterior: nada hecho para esta.
  assert.deepEqual(actasDeAsignacion(v, [viejaE, viejaR]), { entrega: false, recibido: false })
  // Entrega hecha, sin recibido.
  const e1 = acta('e1', 'Entrega', 'AAA111', '2026-10-20', { fecha: '2026-10-20' })
  assert.deepEqual(actasDeAsignacion(v, [viejaE, viejaR, e1]), { entrega: true, recibido: false })
  // Entrega y recibido hechos.
  const r1 = acta('r1', 'Recibido', 'AAA111', '2026-10-30', { fecha: '2026-10-30', acta_entrega_id: 'e1' })
  assert.deepEqual(actasDeAsignacion(v, [viejaE, viejaR, e1, r1]), { entrega: true, recibido: true })
})

test('actasIncompletas: entregas por llenar de vehiculos asignados y actas sin firma del cliente', () => {
  const vehiculos = [
    { placa: 'AAA111', estado: 'En proceso de entrega', fecha_inicio: '2026-10-20' }, // sin acta: por hacer
    { placa: 'BBB222', estado: 'En proceso de entrega', fecha_inicio: '2026-10-20' }, // ya tiene su entrega
    { placa: 'CCC333', estado: 'Disponible' },
  ]
  const eB = acta('eB', 'Entrega', 'BBB222', '2026-10-21', { fecha: '2026-10-21' }) // sin firma
  const eC = acta('eC', 'Entrega', 'CCC333', '2026-09-01', { fecha: '2026-09-01', bloqueada: true })
  const rC = acta('rC', 'Recibido', 'CCC333', '2026-09-05', { fecha: '2026-09-05', acta_entrega_id: 'eC' }) // sin firma, mas antigua
  const f = actasIncompletas(vehiculos, [eB, eC, rC])
  assert.deepEqual(f.porHacer.map((v) => v.placa), ['AAA111'])
  assert.deepEqual(f.sinFirma.map((a) => a.id), ['rC', 'eB'])
  assert.equal(f.total, 3)
  assert.equal(actasIncompletas([], [{ ...eB, bloqueada: true }]).total, 0)
})
