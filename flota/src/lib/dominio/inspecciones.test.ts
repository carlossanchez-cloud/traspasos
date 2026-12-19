import { describe, expect, it } from 'vitest'
import { ITEMS_INSPECCION, checklistVacio, limpiarChecklist, numInspeccion, resumenInspeccion } from './inspecciones'

const todoBien = () => Object.fromEntries(ITEMS_INSPECCION.map((i) => [i.key, { estado: 'Bien', obs: '' }]))

describe('inspecciones', () => {
  it('pide revisar todos los ítems', () => {
    expect(limpiarChecklist(checklistVacio())).toEqual({ error: `Falta revisar: ${ITEMS_INSPECCION[0].label}.` })
  })
  it('una novedad necesita observación', () => {
    const c: any = todoBien(); c.pintura = { estado: 'Novedad', obs: '  ' }
    expect(limpiarChecklist(c)).toEqual({ error: 'Describe la novedad de: Pintura.' })
    c.pintura.obs = 'Rayón en la puerta'
    const r = limpiarChecklist(c) as any
    expect(r.checklist.pintura).toEqual({ estado: 'Novedad', obs: 'Rayón en la puerta' })
    expect(r.checklist.llaves).toEqual({ estado: 'Bien' })
    expect(resumenInspeccion(r.checklist).novedades.map((n) => n.key)).toEqual(['pintura'])
  })
  it('numera INS-0001', () => { expect(numInspeccion({ consecutivo: 7 })).toBe('INS-0007') })
})
