// Cálculos de Gestión de flota (sin base de datos, para poder probarlos): kilometraje adicional, guía de precios de
// repuestos, rentabilidad por vehículo y vencimiento de documentos.
import { daysDiff, todayISO } from './format'

const DIA = 86400000
const t = (iso: string) => new Date(iso + 'T00:00:00').getTime()
const normal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()

// ---- Kilometraje adicional ----
export type ParamKm = { km_dia: number; valor_km: number }
export const PARAM_KM_INICIAL: ParamKm = { km_dia: 150, valor_km: 1000 }

// Un préstamo (fila de historial tipo Asignado): días usados (mínimo 1), km recorridos, km permitidos (días × km_dia)
// y el exceso a cobrar. Si sigue abierto, se usa el km actual del vehículo y hoy como corte (estimado).
export function kmAdicional(h: any, p: ParamKm, kmActualVehiculo?: number | null, hoy = todayISO()) {
  const abierto = !h.fecha_devolucion_real
  const fin = h.fecha_devolucion_real || hoy
  const dias = Math.max(1, daysDiff(h.fecha_inicio, fin))
  const kmFin = abierto ? kmActualVehiculo ?? null : h.km_fin
  const recorrido = h.km_inicio != null && kmFin != null ? Math.max(0, kmFin - h.km_inicio) : null
  const permitidos = dias * p.km_dia
  const exceso = recorrido == null ? null : Math.max(0, recorrido - permitidos)
  return { abierto, dias, recorrido, permitidos, exceso, valor: exceso == null ? null : exceso * p.valor_km }
}

// ---- Guía de precios de repuestos ----
// Agrupa por nombre del repuesto (sin tildes ni mayúsculas) y, si se pide, por referencia del vehículo.
export function guiaPrecios(filas: any[], q = '') {
  const qq = normal(q)
  const grupos = new Map<string, any[]>()
  for (const r of filas) {
    const texto = normal(`${r.repuesto} ${r.marca ?? ''} ${r.referencia_vehiculo ?? ''} ${r.placa ?? ''} ${r.proveedor ?? ''}`)
    if (qq && !qq.split(' ').every((p) => texto.includes(p))) continue
    const k = `${normal(r.repuesto)}|${normal(r.referencia_vehiculo ?? '')}`
    grupos.set(k, [...(grupos.get(k) ?? []), r])
  }
  return [...grupos.values()].map((rs) => {
    const valores = rs.map((r) => Number(r.valor_unitario))
    const ordenadas = [...rs].sort((a, b) => b.fecha.localeCompare(a.fecha))
    return {
      repuesto: ordenadas[0].repuesto,
      referencia: ordenadas[0].referencia_vehiculo ?? null,
      compras: rs.length,
      minimo: Math.min(...valores),
      maximo: Math.max(...valores),
      promedio: valores.reduce((a, b) => a + b, 0) / valores.length,
      ultimo: ordenadas[0],
      mejor: rs.find((r) => Number(r.valor_unitario) === Math.min(...valores)),
      filas: ordenadas,
    }
  }).sort((a, b) => b.compras - a.compras || a.repuesto.localeCompare(b.repuesto))
}

// ---- Rentabilidad ----
// Días de [desde, hasta] (inclusive) que el vehículo estuvo prestado según su historial.
export function diasAsignado(historial: any[], desde: string, hasta: string, hoy = todayISO()) {
  let total = 0
  for (const h of historial) {
    if (h.tipo !== 'Asignado') continue
    const ini = Math.max(t(h.fecha_inicio), t(desde))
    const fin = Math.min(t(h.fecha_devolucion_real || hoy), t(hasta))
    if (fin >= ini) total += Math.round((fin - ini) / DIA) + 1
  }
  return total
}

// Ingreso estimado (días prestado × tarifa diaria) frente a los costos fijos del periodo (gasto mensual del Excel
// prorrateado por día) y lo gastado en mantenimientos y repuestos dentro del periodo.
export function rentabilidad({ dias, diasUsado, tarifaDia, gastoMes, mantenimiento }: { dias: number; diasUsado: number; tarifaDia: number; gastoMes: number | null; mantenimiento: number }) {
  const ingreso = diasUsado * tarifaDia
  const fijos = gastoMes == null ? 0 : (gastoMes / 30) * dias
  const costos = fijos + mantenimiento
  const utilidad = ingreso - costos
  return { ocupacion: dias ? diasUsado / dias : 0, ingreso, fijos, mantenimiento, costos, utilidad, margen: ingreso ? utilidad / ingreso : null, costoDiaUsado: diasUsado ? costos / diasUsado : null }
}

// ---- Documentos ----
export type Vigencia = 'vencido' | 'por vencer' | 'vigente' | 'sin fecha'
export function vigencia(vence: string | null | undefined, hoy = todayISO(), avisoDias = 30): Vigencia {
  if (!vence) return 'sin fecha'
  const d = daysDiff(hoy, vence)
  return d < 0 ? 'vencido' : d <= avisoDias ? 'por vencer' : 'vigente'
}
