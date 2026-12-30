import test from 'node:test'
import assert from 'node:assert/strict'
import { agruparVersiones, contarInformes, filtrarHistorial, resumenBorrador, rutaPdf } from './historialRecobros.js'

const fila = (numero, informe_id, created_at, extra = {}) => ({ id: `f${numero}`, numero, informe_id, created_at, placa: 'FRT482', cliente: 'Bavaria', proveedor: 'Taller Uno', creado_por_email: 'alejo@rentandes.com', creado_por_nombre: 'Alejo', valor_total: 100, ...extra })

test('agrupa las versiones de un mismo informe; el N.º es el de la primera versión', () => {
  const g = agruparVersiones([
    fila(3, 'A', '2026-12-24T10:00:00Z', { valor_total: 300 }),
    fila(1, 'A', '2026-12-20T10:00:00Z'),
    fila(2, 'B', '2026-12-22T10:00:00Z', { placa: 'LQS688' }),
  ])
  assert.deepEqual(g.map((x) => x.id), ['A', 'B']) // el más reciente primero
  assert.equal(g[0].numero, 1)
  assert.equal(g[0].ultima.numero, 3)
  assert.equal(g[0].ultima.valor_total, 300)
  assert.deepEqual(g[0].versiones.map((v) => v.version), [2, 1])
  assert.equal(contarInformes([fila(1, 'A'), fila(2, 'A'), fila(3, 'B')]), 2)
})

test('busca por placa, cliente, proveedor, N.º o persona, y filtra los míos', () => {
  const g = agruparVersiones([
    fila(1, 'A', '2026-12-20T10:00:00Z'),
    fila(2, 'B', '2026-12-22T10:00:00Z', { placa: 'LQS688', cliente: 'Colgate Palmolive', creado_por_email: 'gestor@rentandes.com', creado_por_nombre: 'Laura' }),
  ])
  assert.deepEqual(filtrarHistorial(g, 'lqs').map((x) => x.id), ['B'])
  assert.deepEqual(filtrarHistorial(g, 'palmolive').map((x) => x.id), ['B'])
  assert.deepEqual(filtrarHistorial(g, 'laura').map((x) => x.id), ['B'])
  assert.deepEqual(filtrarHistorial(g, '1').map((x) => x.id), ['A'])
  assert.deepEqual(filtrarHistorial(g, '', 'alejo@rentandes.com').map((x) => x.id), ['A'])
})

test('ruta del PDF con caracteres seguros', () => {
  const r = rutaPdf({ tipo: 'correctivos', informeId: 'abc', placa: 'frt-482', fecha: new Date('2026-12-24T15:04:05.678Z') })
  assert.equal(r, 'correctivos/abc/2026-12-24T15-04-05-678Z_FRT482.pdf')
  assert.match(rutaPdf({ tipo: 'correctivos', informeId: 'abc', placa: '' }), /_SIN_PLACA\.pdf$/)
})

test('resumen del borrador: null si está vacío', () => {
  assert.equal(resumenBorrador(null), null)
  assert.equal(resumenBorrador({ placa: '', lineas: [{ descripcion: '', precio: '0' }] }), null)
  assert.deepEqual(resumenBorrador({ placa: 'FRT482', lineas: [{ descripcion: 'Pastillas', precio: '85000' }, { descripcion: '', precio: '0' }] }), { placa: 'FRT482', lineas: 1 })
})
