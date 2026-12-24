// Recobro por mantenimientos correctivos no incluidos (formato GTS-FOR-003). Mismo cálculo del generador que ya
// usaba el equipo (artifact "Informe de recobro"), con la hora del gestor a $30.251.
// Solo funciones puras: las usan la pantalla (pages/recobros/Correctivos.jsx), el PDF, el CSV y las pruebas.

export const SISTEMAS = ['Aire Acondicionado', 'Accesorios', 'Carrocería', 'Chasis', 'Combustible', 'Dirección', 'Eléctrico',
  'Frenos', 'Llantas', 'Motor', 'RTM', 'Traslados', 'Suspensión', 'Transmisión']
export const ACTIVIDADES = ['Mano de obra', 'Insumo', 'Repuestos']
export const DIFICULTADES = [
  { valor: 25, etiqueta: 'Bajo (+25 %)' },
  { valor: 35, etiqueta: 'Medio (+35 %)' },
  { valor: 50, etiqueta: 'Alto (+50 %)' },
]
export const TIPOS_MANTENIMIENTO = ['CORRECTIVO', 'PREVENTIVO']
export const VALOR_HORA_GESTOR = 30251
export const ADMINISTRACION = 0.10
export const IVA = 0.19
export const CODIGO_FORMATO = 'GTS-FOR-003'

// Número escrito a la colombiana: "$ 1.234.567,5", "85.000", "106.814 km", "85000". También "1,234,567".
export function parseNum(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0
  let s = String(v ?? '').replace(/[^\d.,-]/g, '')
  if (/^-?\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '')
  s = s.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')
  const n = parseFloat(s)
  return Number.isNaN(n) ? 0 : n
}

export const COP = (n) => '$' + Math.round(n || 0).toLocaleString('es-CO')
export const fmtPct = (x) => (Math.round(x * 100) / 100).toLocaleString('es-CO', { maximumFractionDigits: 2 })
const redondear2 = (x) => Math.round(x * 100) / 100

let siguienteId = 0
// Una línea de la tabla. Los números se guardan como texto, tal como se escriben en la celda.
export function nuevaLinea(datos = {}) {
  siguienteId += 1
  return {
    id: `l${Date.now().toString(36)}${siguienteId}`,
    incluir: Boolean(datos.incluir),
    sistema: SISTEMAS.includes(datos.sistema) ? datos.sistema : 'Carrocería',
    actividad: ACTIVIDADES.includes(datos.actividad) ? datos.actividad : 'Mano de obra',
    descripcion: datos.descripcion ? String(datos.descripcion) : '',
    unidad: datos.unidad ? String(datos.unidad) : 'Mo',
    cantidad: datos.cantidad != null ? String(datos.cantidad) : '1',
    precio: datos.precio != null ? String(datos.precio) : '0',
    dcto: '0',
    adic: '0',
    adicAuto: false,
    prorr: '100',
    servAdic: false,
    horas: '0',
    dificultad: 25,
  }
}

// Con descuento, el % adicional embebido sale en (descuento − 5); el gestor lo puede cambiar después.
export function adicDesdeDcto(dcto) {
  const d = parseNum(dcto)
  return d > 0 ? String(Math.max(0, redondear2(d - 5))) : null
}

const prorrateo = (l) => (String(l.prorr ?? '').trim() === '' ? 100 : parseNum(l.prorr))

// Valor neto de una línea.
// - Servicio adicional: (precio × cantidad + horas del gestor × valor hora) × (1 + dificultad); ignora descuento,
//   adicional y prorrateo.
// - Normal: precio × cantidad × (1 − descuento) × (1 + adicional) × prorrateo.
export function netoLinea(l, valorHora = VALOR_HORA_GESTOR) {
  const cant = parseNum(l.cantidad)
  const precio = parseNum(l.precio)
  if (l.servAdic) return (precio * cant + parseNum(l.horas) * valorHora) * (1 + parseNum(l.dificultad) / 100)
  return precio * cant * (1 - parseNum(l.dcto) / 100) * (1 + parseNum(l.adic) / 100) * (prorrateo(l) / 100)
}

export function totales(mant) {
  const admin = mant * ADMINISTRACION
  const antes = mant + admin
  const iva = antes * IVA
  return { mant, admin, antes, iva, total: antes + iva }
}

// Líneas marcadas para recobrar, con los números ya convertidos.
export function lineasIncluidas(lineas, valorHora = VALOR_HORA_GESTOR) {
  return lineas.filter((l) => l.incluir).map((l) => ({
    sistema: l.sistema, actividad: l.actividad, insumo: l.descripcion, unidad: l.unidad,
    cant: parseNum(l.cantidad), precio: parseNum(l.precio), dcto: parseNum(l.dcto), prorr: prorrateo(l),
    servAdic: Boolean(l.servAdic), neto: netoLinea(l, valorHora),
  }))
}

export const totalesDe = (lineas, valorHora) => totales(lineasIncluidas(lineas, valorHora).reduce((s, l) => s + l.neto, 0))

// Lo que ve el cliente en el PDF y el CSV: el % adicional queda escondido dentro del precio o del descuento.
export function presentacionCliente(l) {
  const prorr = l.prorr != null ? l.prorr : 100
  const netoBase = l.neto / ((prorr / 100) || 1)
  const bruto = l.precio * l.cant
  if (netoBase > bruto + 0.5) return { precio: netoBase / (l.cant || 1), dcto: 0, original: netoBase, prorr, neto: l.neto }
  return { precio: l.precio, dcto: bruto > 0 ? (1 - netoBase / bruto) * 100 : 0, original: netoBase, prorr, neto: l.neto }
}

const fFecha = (s) => {
  if (!s) return ''
  const p = String(s).split('-')
  return p.length === 3 ? `${p[2]}/${p[1]}/${p[0]}` : String(s)
}

export const hoyLocal = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

// Todo lo que va en el informe (PDF y CSV), a partir del estado de la pantalla.
export function modeloInforme(estado, valorHora = VALOR_HORA_GESTOR) {
  const lineas = lineasIncluidas(estado.lineas, valorHora)
  return {
    dilig: fFecha(estado.fDilig), ocurr: fFecha(estado.fOcurr), entrada: fFecha(estado.fEntrada),
    placa: (estado.placa || '').toUpperCase(), proveedor: estado.proveedor || '', cliente: estado.cliente || '',
    tipo: estado.tipo || 'CORRECTIVO', km: estado.kmAplica ? estado.km || '' : '', revision: estado.revision || '',
    novedad: estado.novedad || '', concepto: estado.concepto || '',
    gNombre: estado.gNombre || '', gCargo: estado.gCargo || 'Administrador de flota', gTel: estado.gTel || '', gCorreo: estado.gCorreo || '',
    lineas,
    ...totales(lineas.reduce((s, l) => s + l.neto, 0)),
  }
}

export const nombreArchivo = (m, ext) => `Informe_recobro_${(m.placa || 'sin_placa').replace(/[^\w-]/g, '')}.${ext}`

// CSV separado por punto y coma, con BOM para que Excel lea bien las tildes.
export function csvInforme(m) {
  const q = (s) => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`
  const fila = (arr) => arr.map(q).join(';')
  const L = [fila([`INFORME DE RECOBRO — ${CODIGO_FORMATO}`]),
    fila(['Placa', m.placa, 'Cliente', m.cliente]),
    fila(['Proveedor', m.proveedor, 'Tipo', m.tipo]),
    fila(['Fecha ocurrencia', m.ocurr, 'Kilometraje', m.km]), '',
    fila(['Sistema', 'Actividad', 'Insumo', 'Und', 'Cantidad', 'Precio', '% Dcto', 'Vlr. original', '% Prorr.', 'Vlr. neto'])]
  m.lineas.forEach((l) => {
    const c = presentacionCliente(l)
    L.push(fila([l.sistema, l.actividad, l.insumo, l.unidad, l.cant, Math.round(c.precio), fmtPct(c.dcto) + '%', Math.round(c.original), fmtPct(c.prorr) + '%', Math.round(c.neto)]))
  })
  L.push('',
    fila(['', '', '', '', '', '', 'Mantenimiento', Math.round(m.mant)]),
    fila(['', '', '', '', '', '', 'Administración (10%)', Math.round(m.admin)]),
    fila(['', '', '', '', '', '', 'IVA (19%)', Math.round(m.iva)]),
    fila(['', '', '', '', '', '', 'Valor total', Math.round(m.total)]))
  return '\uFEFF' + L.join('\r\n')
}

// ---------- Lectura de la cotización sin IA ----------
// Se usa cuando la IA no está disponible: busca en el texto del PDF las filas con descripción y valores.

const sinTildes = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

// Palabras que delatan el sistema del vehículo. El orden importa: lo más específico va primero.
const PISTAS_SISTEMA = [
  ['RTM', ['rtm', 'tecnomecanica', 'revision tecnico']],
  ['Traslados', ['traslado', 'grua', 'remolque']],
  ['Aire Acondicionado', ['aire acondicionado', 'a/c', 'compresor', 'condensador', 'evaporador', 'filtro de cabina', 'filtro cabina', 'gas refrigerante']],
  ['Dirección', ['direccion', 'cremallera', 'terminal de direccion', 'bomba hidraulica']],
  ['Transmisión', ['embrague', 'clutch', 'transmision', 'caja de cambios', 'cardan', 'diferencial', 'eje ', 'homocinetica']],
  ['Frenos', ['freno', 'pastilla', 'disco', 'banda', 'campana', 'mordaza', 'caliper']],
  ['Llantas', ['llanta', 'neumatico', 'rin ', 'balanceo', 'alineacion', 'rotacion', 'pinchazo', 'valvula']],
  ['Suspensión', ['amortiguador', 'suspension', 'tijera', 'buje', 'rotula', 'espiral', 'estabilizadora', 'terminal']],
  ['Combustible', ['combustible', 'gasolina', 'diesel', 'acpm', 'tanque', 'inyector']],
  ['Eléctrico', ['bateria', 'bombillo', 'luz', 'luces', 'fusible', 'alternador', 'arranque', 'sensor', 'electric', 'testigo', 'cableado', 'rele', 'stop', 'farola', 'exploradora']],
  ['Carrocería', ['bomper', 'parachoque', 'puerta', 'capo', 'guardafango', 'pintura', 'latoneria', 'espejo', 'vidrio', 'parabrisas', 'panoramico', 'carroceria', 'stop trasero', 'emblema']],
  ['Motor', ['motor', 'aceite', 'filtro', 'bujia', 'correa', 'empaque', 'culata', 'refrigerante', 'radiador', 'termostato', 'bomba de agua', 'sincronizacion']],
  ['Chasis', ['chasis']],
  ['Accesorios', ['tapete', 'accesorio', 'extintor', 'botiquin', 'kit de carretera']],
]

export function adivinarSistema(texto) {
  const t = ` ${sinTildes(String(texto || ''))} `
  for (const [sistema, pistas] of PISTAS_SISTEMA) if (pistas.some((p) => t.includes(p))) return sistema
  return 'Carrocería'
}

const PISTAS_MANO_OBRA = ['servicio', 'mano de obra', 'm.o', 'cambio', 'revision', 'diagnostico', 'alineacion', 'balanceo',
  'instalacion', 'desmonte', 'montaje', 'reparacion', 'ajuste', 'limpieza', 'lavado', 'escaneo', 'pintura', 'latoneria', 'traslado']
export function adivinarActividad(texto) {
  const t = sinTildes(String(texto || ''))
  if (/\bproducto\b/.test(t)) return 'Insumo'
  if (/\brepuesto/.test(t)) return 'Repuestos'
  return PISTAS_MANO_OBRA.some((p) => t.includes(p)) ? 'Mano de obra' : 'Insumo'
}

// Filas que no son ítems de la cotización.
const NO_ES_LINEA = /(sub\s*-?total|^total|\btotal\b|\biva\b|impuesto|descuento|retenci|valor\s+a\s+pagar|\bnit\b|tel[eé]fono|celular|direcci[oó]n:|correo|e-?mail|fecha|placa|kilometraje|cotizaci[oó]n\s*(n|no|#)|p[aá]gina|vigencia|forma de pago|cliente|asesor|resoluci[oó]n)/i

const esDinero = (c) => /^\$?\s?\d{1,3}([.,]\d{3})+([.,]\d{1,2})?$/.test(c) || /^\$?\s?\d{4,}([.,]\d{1,2})?$/.test(c)
const esCantidad = (c) => /^\d{1,3}([.,]\d{1,2})?$/.test(c)

function limpiarDescripcion(t) {
  return t.replace(/^\s*(servicio|producto)\s*\/\s*/i, '').replace(/^\s*(\d{1,4}|[A-Z0-9-]{4,})\s+(?=[A-Za-zÁÉÍÓÚÑáéíóúñ])/, '').replace(/\s{2,}/g, ' ').trim()
}

// Una fila de texto del PDF (celdas separadas por dos o más espacios) → línea de la tabla, o null.
export function lineaDesdeFila(fila) {
  if (!fila || NO_ES_LINEA.test(fila)) return null
  const celdas = fila.split(/\s{2,}/).map((c) => c.trim()).filter(Boolean)
  const textos = celdas.filter((c) => /[A-Za-zÁÉÍÓÚÑáéíóúñ]{3,}/.test(c))
  if (!textos.length) return null
  const valores = celdas.filter(esDinero).map(parseNum)
  if (!valores.length) return null
  const cantidades = celdas.filter((c) => esCantidad(c) && !esDinero(c)).map(parseNum).filter((n) => n > 0)
  let cantidad = cantidades.length ? cantidades[cantidades.length - 1] : 1
  let precio = valores[0]
  if (valores.length >= 2) {
    // Busca un valor unitario que, por la cantidad, dé alguno de los valores siguientes (el total de la fila).
    const par = valores.slice(0, -1).map((u, i) => [u, i]).find(([u, i]) => valores.slice(i + 1).some((t) => Math.abs(u * cantidad - t) <= Math.max(1, t * 0.01)))
    if (par) precio = par[0]
    else {
      const total = valores[valores.length - 1]
      const q = total / valores[0]
      if (Math.abs(q - Math.round(q)) < 0.01 && Math.round(q) >= 1) cantidad = Math.round(q)
    }
  }
  const descripcion = limpiarDescripcion(textos.join(' '))
  if (descripcion.length < 3) return null
  return { sistema: adivinarSistema(descripcion), actividad: adivinarActividad(fila), descripcion, unidad: 'Mo', cantidad, precio }
}

export function leerCotizacionSinIA(texto) {
  const filas = String(texto || '').split(/\r?\n/)
  const plano = filas.join(' ')
  const placa = (plano.match(/placa\W{0,6}([A-Z]{3}\s?-?\d{2}[0-9A-Z])\b/i) || plano.match(/\b([A-Z]{3}-?\d{3})\b/) || [])[1]
  const km = (plano.match(/(kilometraje|km)\W{0,6}([\d.,]{3,})/i) || [])[2]
  return {
    cabecera: { placa: placa ? placa.replace(/[\s-]/g, '').toUpperCase() : '', proveedor: '', kilometraje: km || '' },
    lineas: filas.map(lineaDesdeFila).filter(Boolean),
  }
}
