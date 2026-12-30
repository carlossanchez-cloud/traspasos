// Constantes del checklist de actas, compartidas entre la vista del gestor (Actas.jsx,
// autenticada) y la vista publica sin login del cliente (ActaPublica.jsx) para que ambas
// rendericen el mismo checklist con el mismo estilo, sin duplicar el objeto.
export type Entrada = { estado: string; obs: string; foto?: string }
export type Grupo = Entrada & { partes?: Record<string, Entrada> }
// Ademas de los grupos, el checklist guardado lleva datos del acta (fotos_recorrido, fotos_publicas, ...).
export type Checklist = Record<string, any>

export const CHECK_ITEMS = ['Carrocería', 'Llantas', 'Interior', 'Luces', 'Documentos en el vehículo', 'Kit de carretera']
// Items que se despliegan en sub-partes, cada una con su propio estado. Se guardan dentro del
// mismo item del checklist (checklist['Carrocería'].partes), asi las actas viejas sin partes siguen leyendose.
export const SUB_ITEMS: Record<string, string[]> = {
  'Carrocería': [
    'Puerta delantera izquierda', 'Puerta delantera derecha', 'Puerta trasera izquierda', 'Puerta trasera derecha',
    'Capó', 'Baúl', 'Techo', 'Guardabarro delantero izquierdo', 'Guardabarro delantero derecho',
    'Costado izquierdo', 'Costado derecho', 'Bumper delantero', 'Bumper trasero',
  ],
  'Llantas': [
    'Posición 1 — Delantera izquierda', 'Posición 2 — Delantera derecha', 'Posición 3 — Trasera derecha',
    'Posición 4 — Trasera izquierda', 'Posición 5 — Repuesto',
  ],
  'Interior': ['Tapizados', 'Carteras de puertas', 'Techo', 'Volante', 'Palanca de cambios', 'Tablero de instrumentos'],
  'Luces': ['Delanteras', 'Traseras', 'Interiores'],
  'Documentos en el vehículo': ['SOAT', 'Tecnomecánica', 'Póliza todo riesgo', 'Tarjeta de propiedad'],
  'Kit de carretera': ['Botiquín', 'Extintor', 'Chaleco', 'Linterna', 'Conos', 'Herramienta', 'Gato', 'Cruceta', 'Tacos de seguridad'],
}
export const ESTADOS = ['Bueno', 'Regular', 'Malo']
// Las partes de Documentos no se califican por estado fisico sino por vigencia.
export const ESTADOS_DOCUMENTO = ['Vigente', 'Vencido', 'No aplica', 'No se encuentra']
// Opciones de las partes de un item; la primera es la que viene por defecto.
export const estadosParte = (item: string) => (item === 'Documentos en el vehículo' ? ESTADOS_DOCUMENTO : ESTADOS)
export const ESTADO_COLOR: Record<string, string> = {
  Bueno: 'bg-emerald-600 text-white border-emerald-600',
  Regular: 'bg-amber-500 text-white border-amber-500',
  Malo: 'bg-red-600 text-white border-red-600',
  Vigente: 'bg-emerald-600 text-white border-emerald-600',
  Vencido: 'bg-red-600 text-white border-red-600',
  'No aplica': 'bg-slate-500 text-white border-slate-500',
  'No se encuentra': 'bg-amber-500 text-white border-amber-500',
}
// Estados que no son una novedad: no piden observacion ni suman al contador "con novedad".
export const esNovedad = (estado: string) => !['Bueno', 'Vigente', 'No aplica'].includes(estado)

// El estado general de un item con partes ya no se elige a mano: se resume de sus partes
// (lo peor que tenga). Vencido / No se encuentra cuentan como Malo.
export const resumenEstado = (partes?: Record<string, Entrada>) => {
  const estados = Object.values(partes || {}).map((p) => p.estado)
  if (estados.some((e) => ['Malo', 'Vencido', 'No se encuentra'].includes(e))) return 'Malo'
  if (estados.includes('Regular')) return 'Regular'
  return 'Bueno'
}
export const conResumen = (checklist: Checklist): Checklist => Object.fromEntries(Object.entries(checklist).map(([k, v]: [string, any]) => [k, v?.partes
  ? { ...v, estado: resumenEstado(v.partes) }
  : v]))

// Partes en Regular/Malo/Vencido que exigen una foto como prueba de lo marcado. "No se encuentra"
// no pide foto: no hay nada que fotografiar.
export const fotoKey = (item: string, parte: string) => `${item}::${parte}`
export const novedadesConFoto = (checklist: Checklist) => CHECK_ITEMS.flatMap((item) => (SUB_ITEMS[item] || [])
  .filter((parte) => {
    const e = checklist[item]?.partes?.[parte]?.estado
    return e && esNovedad(e) && e !== 'No se encuentra'
  })
  .map((parte) => ({ item, parte, key: fotoKey(item, parte), ...checklist[item].partes[parte] })))

const emptyEntry = (estado = 'Bueno'): Entrada => ({ estado, obs: '' })
export const emptyChecklist = (): Record<string, Grupo> => Object.fromEntries(CHECK_ITEMS.map((k) => [k, SUB_ITEMS[k]
  ? { ...emptyEntry(), partes: Object.fromEntries(SUB_ITEMS[k].map((p) => [p, emptyEntry(estadosParte(k)[0])])) }
  : emptyEntry()]))

// Fotos obligatorias del acta, en el orden en que se toman dando la vuelta al carro: se arranca en la
// esquina delantera izquierda, se camina por el lado izquierdo hacia atras, se cruza por detras y se
// vuelve por el lado derecho; al final, el interior y el tablero.
export const FOTOS_RECORRIDO = [
  { key: 'diagonal-delantera-izquierda', silueta: 'delantera-izquierda', label: 'Diagonal delantera izquierda', ayuda: 'Párate en la esquina delantera izquierda y encuadra el frente y el costado izquierdo.' },
  { key: 'diagonal-trasera-izquierda', silueta: 'trasera-izquierda', label: 'Diagonal trasera izquierda', ayuda: 'Camina por el lado izquierdo hasta la esquina trasera y encuadra la parte trasera y el costado izquierdo.' },
  { key: 'diagonal-trasera-derecha', silueta: 'trasera-derecha', label: 'Diagonal trasera derecha', ayuda: 'Pasa por detrás hasta la esquina trasera derecha y encuadra la parte trasera y el costado derecho.' },
  { key: 'diagonal-delantera-derecha', silueta: 'delantera-derecha', label: 'Diagonal delantera derecha', ayuda: 'Camina por el lado derecho hasta la esquina delantera y encuadra el frente y el costado derecho.' },
  { key: 'habitaculo', silueta: 'habitaculo', label: 'Habitáculo interior', ayuda: 'Desde el asiento trasero, toma el interior completo: sillas delanteras, timón, tablero y consola.' },
  { key: 'tablero', silueta: 'tablero', label: 'Tablero con motor encendido', ayuda: 'Enciende el motor y toma el tablero de instrumentos: kilometraje, combustible y testigos visibles.' },
]
export const siguienteRecorrido = (fotos: Record<string, unknown>) => FOTOS_RECORRIDO.find((f) => !fotos[f.key])

export const MAX_FILE_BYTES = 8 * 1024 * 1024 // 8MB — fotos de celular normales caben, evita subir cualquier cosa gigante
export const isValidImage = (file: File) => file.type.startsWith('image/') && file.size <= MAX_FILE_BYTES
