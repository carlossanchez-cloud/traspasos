import { test } from 'vitest'
import assert from 'node:assert/strict'
import { diasAsignado, guiaPrecios, kmAdicional, rentabilidad, vigencia } from './gestionFlota'

const P = { km_dia: 100, valor_km: 1000 }

test('kmAdicional: cobra solo lo que pasa de días × km por día', () => {
  const r = kmAdicional({ fecha_inicio: '2026-12-01', fecha_devolucion_real: '2026-12-04', km_inicio: 1000, km_fin: 1500 }, P)
  assert.deepEqual([r.dias, r.recorrido, r.permitidos, r.exceso, r.valor, r.abierto], [3, 500, 300, 200, 200000, false])
})

test('kmAdicional: mismo día cuenta 1 y sin exceso no cobra', () => {
  const r = kmAdicional({ fecha_inicio: '2026-12-01', fecha_devolucion_real: '2026-12-01', km_inicio: 1000, km_fin: 1050 }, P)
  assert.equal(r.dias, 1); assert.equal(r.exceso, 0); assert.equal(r.valor, 0)
})

test('kmAdicional: abierto usa el km actual y hoy; sin km no calcula', () => {
  const r = kmAdicional({ fecha_inicio: '2026-12-01', km_inicio: 1000 }, P, 1900, '2026-12-05')
  assert.deepEqual([r.abierto, r.dias, r.exceso], [true, 4, 500])
  assert.equal(kmAdicional({ fecha_inicio: '2026-12-01', fecha_devolucion_real: '2026-12-02' }, P).valor, null)
})

test('guiaPrecios: agrupa sin tildes y por referencia, con mínimo, promedio y último', () => {
  const g = guiaPrecios([
    { repuesto: 'Filtro de aceite', referencia_vehiculo: 'AMAROK', valor_unitario: 50000, fecha: '2026-01-01', proveedor: 'A' },
    { repuesto: 'filtro de ACEITE', referencia_vehiculo: 'amarok', valor_unitario: 40000, fecha: '2026-06-01', proveedor: 'B' },
    { repuesto: 'Pastillas', referencia_vehiculo: 'AMAROK', valor_unitario: 200000, fecha: '2026-03-01' },
  ])
  assert.equal(g.length, 2)
  assert.deepEqual([g[0].compras, g[0].minimo, g[0].promedio, g[0].ultimo.proveedor, g[0].mejor.proveedor], [2, 40000, 45000, 'B', 'B'])
  assert.equal(guiaPrecios(g[0].filas, 'filtro amarok').length, 1)
  assert.equal(guiaPrecios(g[0].filas, 'llanta').length, 0)
})

test('diasAsignado: cuenta solo la parte dentro del periodo', () => {
  const h = [{ tipo: 'Asignado', fecha_inicio: '2026-11-25', fecha_devolucion_real: '2026-12-05' }, { tipo: 'Taller', fecha_inicio: '2026-12-10', fecha_devolucion_real: '2026-12-12' }]
  assert.equal(diasAsignado(h, '2026-12-01', '2026-12-31'), 5)
  assert.equal(diasAsignado([{ tipo: 'Asignado', fecha_inicio: '2026-12-20' }], '2026-12-01', '2026-12-31', '2026-12-22'), 3)
})

test('rentabilidad: ingreso por días usados menos fijos prorrateados y mantenimiento', () => {
  const r = rentabilidad({ dias: 30, diasUsado: 15, tarifaDia: 100000, gastoMes: 900000, mantenimiento: 300000 })
  assert.deepEqual([r.ocupacion, r.ingreso, r.fijos, r.costos, r.utilidad], [0.5, 1500000, 900000, 1200000, 300000])
  assert.equal(r.margen, 0.2)
})

test('vigencia de documentos', () => {
  assert.equal(vigencia('2026-12-01', '2026-12-19'), 'vencido')
  assert.equal(vigencia('2027-01-10', '2026-12-19'), 'por vencer')
  assert.equal(vigencia('2027-06-01', '2026-12-19'), 'vigente')
  assert.equal(vigencia(null), 'sin fecha')
})
