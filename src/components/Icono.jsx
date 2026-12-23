import {
  CalendarCheck, CarProfile, ChartBar, ClipboardText, FolderOpen, Gauge, Handshake, Invoice, Key, ListChecks, ListPlus, MapTrifold,
  PresentationChart, Receipt, ShieldCheck, Signature, SquaresFour, SteeringWheel, Tag, Toolbox, TrendUp, Warehouse, Wrench,
} from '@phosphor-icons/react'

// Íconos del menú principal (Phosphor, estilo duotono). El relleno toma el color de --duo (ver .duo en index.css);
// el trazo, el color del texto.
const ICONOS = {
  flota: CarProfile, mapa: MapTrifold, solicitar: ClipboardText, asignaciones: Key, actas: Signature, informes: PresentationChart,
  gastos: Receipt, inventario: Warehouse, resumen: SquaresFour, tecnico: Wrench, comercial: Handshake, 'gestion-flota': SteeringWheel,
  mantenimiento: Wrench, kilometraje: Gauge, repuestos: Tag, documental: FolderOpen, rentabilidad: TrendUp, kpis: ChartBar,
  operaciones: ListChecks, inspecciones: ClipboardText, recobros: Invoice, admin: ShieldCheck,
  'fin-contrato': CalendarCheck, correctivos: Toolbox, 'servicios-adicionales': ListPlus,
}

export function Icono({ nombre, className = '', peso = 'duotone' }) {
  const I = ICONOS[nombre] ?? SquaresFour
  return <I weight={peso} className={`duo shrink-0 ${className}`} aria-hidden="true" />
}

const TAM = { sm: 'w-7 h-7 rounded-lg [&_svg]:w-4 [&_svg]:h-4', md: 'w-11 h-11 rounded-xl [&_svg]:w-6 [&_svg]:h-6', lg: 'w-14 h-14 rounded-2xl [&_svg]:w-8 [&_svg]:h-8' }

// Emblema de un módulo: placa con el ícono duotono. petroleo = trazo blanco y relleno menta; menta = placa menta
// (módulo destacado); lateral = más suave, para el menú lateral; apagado = módulo sin permiso.
const VARIANTE = {
  petroleo: ['from-petroleo-500 to-petroleo-900', 'text-white [--duo:var(--color-menta-500)]'],
  menta: ['from-menta-500 to-menta-700', 'text-petroleo-900 [--duo:var(--color-menta-200)]'],
  lateral: ['from-petroleo-300/70 to-petroleo-700 ring-1 ring-white/15', 'text-white [--duo:var(--color-menta-500)]'],
  apagado: ['from-slate-300 to-slate-400', 'text-white [--duo:var(--color-slate-200)]'],
}

export function Emblema({ icono, tamano = 'md', variante = 'petroleo' }) {
  const [placa, trazo] = VARIANTE[variante]
  return (
    <span className={`grid place-items-center shrink-0 bg-gradient-to-br shadow-[0_2px_6px_-1px_rgb(0_34_31/0.45),inset_0_1px_0_rgb(255_255_255/0.12)] ${placa} ${TAM[tamano]}`}>
      <Icono nombre={icono} className={trazo} />
    </span>
  )
}
