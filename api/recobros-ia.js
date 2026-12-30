// Función de Vercel: la IA del recobro por correctivos. Lee la cotización del taller (texto o PDF) y redacta el
// concepto técnico. Solo responde a usuarios con sesión iniciada en la app (token de Supabase).
// Necesita la variable ANTHROPIC_API_KEY en Vercel; sin ella responde 503 y la pantalla lee el PDF sin IA.
import Anthropic from '@anthropic-ai/sdk'
import { betaJSONSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/beta/json-schema'
import { ACTIVIDADES, SISTEMAS } from '../src/lib/recobroCorrectivo.js'

export const config = { maxDuration: 60 }

const MODELO = 'claude-opus-5-6'
const MAX_PDF_BASE64 = 4_000_000 // Vercel acepta cuerpos de hasta 4,5 MB
const MAX_TEXTO = 120_000

const ESQUEMA_COTIZACION = {
  type: 'object',
  additionalProperties: false,
  required: ['cabecera', 'lineas'],
  properties: {
    cabecera: {
      type: 'object',
      additionalProperties: false,
      required: ['placa', 'proveedor', 'kilometraje', 'subtotalSinIva', 'totalConIva'],
      properties: {
        placa: { type: 'string' }, proveedor: { type: 'string' }, kilometraje: { type: 'string' },
        // Para comprobar en la app que los precios de las líneas quedaron sin IVA.
        subtotalSinIva: { type: 'number' }, totalConIva: { type: 'number' },
      },
    },
    lineas: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['actividad', 'sistema', 'descripcion', 'unidad', 'cantidad', 'precioUnitario'],
        properties: {
          actividad: { type: 'string', enum: ACTIVIDADES },
          sistema: { type: 'string', enum: SISTEMAS },
          descripcion: { type: 'string' },
          unidad: { type: 'string' },
          cantidad: { type: 'number' },
          precioUnitario: { type: 'number' },
        },
      },
    },
  },
}

const ESQUEMA_CONCEPTO = {
  type: 'object',
  additionalProperties: false,
  required: ['novedad', 'concepto'],
  properties: { novedad: { type: 'string' }, concepto: { type: 'string' } },
}

const SISTEMA_COTIZACION = `Lees cotizaciones de talleres y proveedores de vehículos para rentandes, una empresa de renting de flota en Colombia.
Extrae la cabecera (placa del vehículo, nombre del proveedor o taller y kilometraje si aparece; cadena vacía si no aparece) y todas las líneas de la cotización.
Para cada línea:
- actividad: "Mano de obra" para servicios; "Insumo" para productos o materiales; "Repuestos" solo si la cotización lo llama repuesto.
- sistema: el sistema del vehículo al que pertenece la línea.
- descripcion: el texto del ítem, sin prefijos como "Servicio /" o "Producto /".
- unidad: la de la cotización; "Mo" si no trae.
- cantidad: las unidades del ítem (columna Cant., Cantidad o Unidades). Nunca tomes como cantidad la tarifa del IVA (19, 5, "19%", "19,00") ni un porcentaje de descuento; si el ítem no trae cantidad, es 1.
- precioUnitario: el valor de UNA unidad SIN IVA, en pesos, sin separadores de miles. Rentandes siempre trabaja con valores sin IVA:
  - Si la cotización trae el valor unitario antes de IVA, usa ese.
  - Si solo trae valores con IVA incluido, quítale el IVA (divide por 1,19, o por 1 + la tarifa que indique la fila).
  - Si la fila trae descuento del taller, usa el valor unitario ya con ese descuento.
  - Comprueba: cantidad × precioUnitario debe dar el valor de la fila antes de IVA.
- En la cabecera, subtotalSinIva es el subtotal antes de IVA del documento y totalConIva el total a pagar con IVA (0 si no aparecen).
Las líneas salen SOLO de la tabla de ítems (repuestos, insumos y mano de obra). Nunca conviertas en línea el nombre o el NIT del taller o del cliente, direcciones, teléfonos, datos del vehículo, números de factura o resolución, cuentas bancarias ni textos del pie de página.
No inventes líneas ni valores. No incluyas subtotales, descuentos globales, IVA ni totales como líneas.`

const SISTEMA_CONCEPTO = `Redactas, en español técnico-mecánico formal, el diagnóstico de informes de mantenimiento correctivo de rentandes, una empresa de renting de flota en Colombia. El informe sustenta ante el cliente por qué se le cobra la reparación.
- novedad: una frase corta con lo que motivó el ingreso del vehículo (por ejemplo: "Se ingresa vehículo por testigos.").
- concepto: un párrafo corrido, sin viñetas, que explique el análisis de la falla, la causa raíz (distinguiendo desgaste o fatiga natural de daño por mala operación o causa del cliente) y las acciones tomadas, coherente con las actividades listadas. No inventes hallazgos que no se desprendan de los datos.`

async function sesionValida(req) {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const anon = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')
  if (!url || !anon || !token) return false
  try {
    const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } })
    return r.ok
  } catch {
    return false
  }
}

async function pedir(client, { system, contenido, esquema, effort }) {
  const msg = await client.beta.messages.parse({
    model: MODELO,
    max_tokens: 16000,
    // Si la IA declina por sus filtros de seguridad, la API reintenta sola con otro modelo.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort, format: betaJSONSchemaOutputFormat(esquema) },
    system,
    messages: [{ role: 'user', content: contenido }],
  })
  if (msg.stop_reason !== 'end_turn' || !msg.parsed_output) {
    const e = new Error(`respuesta incompleta (${msg.stop_reason})`)
    e.codigo = msg.stop_reason === 'refusal' ? 'rechazo' : 'incompleta'
    throw e
  }
  return msg.parsed_output
}

function leerCotizacion(client, { texto, pdfBase64 }) {
  const contenido = []
  if (pdfBase64) contenido.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: pdfBase64 } })
  contenido.push({ type: 'text', text: texto ? `Texto extraído de la cotización (PDF):\n\n${texto}` : 'La cotización es el PDF adjunto.' })
  return pedir(client, { system: SISTEMA_COTIZACION, contenido, esquema: ESQUEMA_COTIZACION, effort: 'low' })
}

function redactarConcepto(client, { placa, km, sintoma, novedad, lineas }) {
  const texto = [
    `Vehículo placa: ${placa || 'N/D'}. Kilometraje: ${km || 'N/D'}.`,
    `Novedad reportada por el cliente: ${novedad || 'N/D'}.`,
    `Síntoma o hallazgo: ${sintoma || 'N/D'}.`,
    'Actividades y repuestos aplicados (por sistema):',
    ...lineas.map((l) => `- [${l.sistema}] ${l.actividad}: ${l.insumo}`),
  ].join('\n')
  return pedir(client, { system: SISTEMA_CONCEPTO, contenido: [{ type: 'text', text: texto }], esquema: ESQUEMA_CONCEPTO, effort: 'medium' })
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'metodo' })
  if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'sin_clave' })
  if (!(await sesionValida(req))) return res.status(401).json({ error: 'sesion' })

  const body = req.body || {}
  const client = new Anthropic()
  try {
    if (body.accion === 'leer') {
      const texto = typeof body.texto === 'string' ? body.texto.slice(0, MAX_TEXTO) : ''
      const pdfBase64 = typeof body.pdfBase64 === 'string' ? body.pdfBase64 : ''
      if (!texto && !pdfBase64) return res.status(400).json({ error: 'sin_datos' })
      if (pdfBase64.length > MAX_PDF_BASE64) return res.status(413).json({ error: 'pdf_grande' })
      return res.status(200).json(await leerCotizacion(client, { texto, pdfBase64: texto ? '' : pdfBase64 }))
    }
    if (body.accion === 'concepto') {
      const lineas = Array.isArray(body.lineas) ? body.lineas.slice(0, 200) : []
      if (!lineas.length) return res.status(400).json({ error: 'sin_lineas' })
      return res.status(200).json(await redactarConcepto(client, { ...body, lineas }))
    }
    return res.status(400).json({ error: 'accion' })
  } catch (e) {
    if (e?.codigo) return res.status(502).json({ error: e.codigo })
    if (e instanceof Anthropic.RateLimitError) return res.status(429).json({ error: 'limite' })
    if (e instanceof Anthropic.AuthenticationError) return res.status(503).json({ error: 'clave_invalida' })
    if (e instanceof Anthropic.APIError) return res.status(502).json({ error: 'api', detalle: e.status })
    console.error('recobros-ia', e)
    return res.status(500).json({ error: 'interno' })
  }
}
