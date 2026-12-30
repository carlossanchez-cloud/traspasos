import {
  CarProfile, ChartBar, ClipboardText, FolderOpen, Gauge, Handshake, Invoice, Key, ListChecks, MapTrifold, PresentationChart,
  Receipt, ShieldCheck, Signature, SquaresFour, SteeringWheel, Tag, TrendUp, Warehouse, Wrench,
} from '@phosphor-icons/react/dist/ssr'
import type { Icon } from '@phosphor-icons/react'
import { cn } from '@/lib/cn'

// Íconos de la navegación (Phosphor, estilo duotono). navegacion.ts los nombra como texto.
// El relleno del duotono toma el color de --duo (ver .duo en globals.css); el trazo, el color del texto.
const ICONOS: Record<string, Icon> = {
  flota: CarProfile, mapa: MapTrifold, solicitar: ClipboardText, asignaciones: Key, actas: Signature, informes: PresentationChart,
  gastos: Receipt, inventario: Warehouse, resumen: SquaresFour, tecnico: Wrench, comercial: Handshake, 'gestion-flota': SteeringWheel,
  mantenimiento: Wrench, kilometraje: Gauge, repuestos: Tag, documental: FolderOpen, rentabilidad: TrendUp, kpis: ChartBar,
  operaciones: ListChecks, inspecciones: ClipboardText, recobros: Invoice, admin: ShieldCheck,
}

export function Icono({ nombre, className, peso = 'duotone' }: { nombre: string; className?: string; peso?: 'duotone' | 'bold' | 'fill' | 'regular' }) {
  const I = ICONOS[nombre] ?? SquaresFour
  return <I weight={peso} className={cn('duo shrink-0', className)} aria-hidden="true" />
}
