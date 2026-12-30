import { test } from 'vitest'
import assert from 'node:assert/strict'
import { cambiosRecobro, numRecobro, totalRecobro } from './recobros'

const base = { cliente: 'ACME', tipo: 'Daños', estado: 'Borrador', fecha: '2026-12-01', items: [{ concepto: 'Bómper', cantidad: 1, valor_unitario: 500000 }] }

test('total y número', () => {
  assert.equal(totalRecobro([{ concepto: 'a', cantidad: 2, valor_unitario: 1000 }, { concepto: 'b', cantidad: 1, valor_unitario: 500 }]), 2500)
  assert.equal(numRecobro({ consecutivo: 7 }), 'REC-0007')
})

test('cambiosRecobro: campos, ítems y total', () => {
  const b = { ...base, estado: 'Enviado al cliente', items: [{ concepto: 'Bómper', cantidad: 1, valor_unitario: 450000 }] }
  const c = cambiosRecobro(base, b).map((x) => x.campo)
  assert.deepEqual(c, ['Estado', 'Ítem quitado', 'Ítem agregado', 'Total'])
  assert.equal(cambiosRecobro(base, { ...base }).length, 0)
})
