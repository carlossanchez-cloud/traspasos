import { Emblema } from './Icono'

// Piezas compartidas de las pantallas internas, con el mismo lenguaje del menú principal (ver .panel, .campo,
// .btn-primario en index.css).

// Encabezado de una pantalla: emblema del módulo (el mismo del menú), título, una línea de explicación y, a la
// derecha, las acciones de la pantalla.
export function Encabezado({ icono, titulo, descripcion, children, className = '' }) {
  return (
    <header className={`mb-6 flex flex-wrap items-center gap-x-6 gap-y-4 ${className}`}>
      <div className="flex items-center gap-4 min-w-0 flex-1 basis-80">
        {icono && <span className="hidden sm:block"><Emblema icono={icono} /></span>}
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-[1.75rem] leading-tight font-extrabold tracking-tight text-petroleo-800 text-balance">{titulo}</h1>
          {descripcion && <p className="mt-1 text-[15px] text-slate-600 text-pretty">{descripcion}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}

// Campo de formulario: etiqueta arriba, el control y, si hace falta, una ayuda debajo.
export function Campo({ etiqueta, obligatorio, ayuda, className = '', children }) {
  return (
    <label className={`block ${className}`}>
      <span className="etiqueta">
        {etiqueta}
        {obligatorio && <span className="text-menta-700" aria-hidden="true"> *</span>}
      </span>
      {children}
      {ayuda && <span className="block mt-1.5 text-xs text-slate-500">{ayuda}</span>}
    </label>
  )
}

// Bloque dentro de un panel: título y explicación a la izquierda (en pantallas anchas) y los campos a la derecha.
export function Seccion({ titulo, descripcion, children }) {
  return (
    <section className="grid gap-x-10 gap-y-4 px-5 py-6 sm:px-7 lg:grid-cols-[13rem_1fr] border-t border-slate-100 first:border-t-0">
      <div>
        <h2 className="text-[15px] font-bold text-petroleo-800">{titulo}</h2>
        {descripcion && <p className="mt-1 text-[13px] leading-relaxed text-slate-500">{descripcion}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  )
}
