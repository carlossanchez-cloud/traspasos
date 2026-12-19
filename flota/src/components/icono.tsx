import {
  Boxes, Car, ChartColumn, ClipboardCheck, ClipboardList, ClipboardPlus, FileSignature, FileText, Gauge, Handshake,
  LayoutDashboard, Map, Receipt, Shield, Tag, TrendingUp, Wrench, type LucideIcon,
} from 'lucide-react'

// Iconos por nombre (los modulos y pantallas de navegacion.ts los nombran como texto).
const ICONOS: Record<string, LucideIcon> = {
  Boxes, Car, ChartColumn, ClipboardCheck, ClipboardList, ClipboardPlus, FileSignature, FileText, Gauge, Handshake,
  LayoutDashboard, Map, Receipt, Shield, Tag, TrendingUp, Wrench,
}

export function Icono({ nombre, className }: { nombre: string; className?: string }) {
  const I = ICONOS[nombre] ?? FileText
  return <I className={className} />
}
