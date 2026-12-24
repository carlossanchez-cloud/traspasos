import { supabase } from './supabaseClient'

// Lado del navegador de la IA del recobro por correctivos: saca el texto del PDF y llama a /api/recobros-ia.

const MAX_PDF_BYTES = 3_000_000 // en base64 debe caber en el límite de Vercel (4,5 MB)

// Texto del PDF agrupado por renglones; las celdas de un mismo renglón quedan separadas por dos espacios.
export async function textoDePdf(archivo) {
  const [pdfjs, { default: worker }] = await Promise.all([
    import('pdfjs-dist/legacy/build/pdf.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) }).promise
  let salida = ''
  for (let p = 1; p <= pdf.numPages; p++) {
    const pagina = await pdf.getPage(p)
    const { items } = await pagina.getTextContent()
    const filas = new Map()
    items.forEach((it) => {
      if (!it.str || !it.str.trim()) return
      const y = Math.round(it.transform[5] / 3)
      if (!filas.has(y)) filas.set(y, [])
      filas.get(y).push(it)
    })
    const ys = [...filas.keys()].sort((a, b) => b - a)
    salida += `\n--- Página ${p} ---\n` + ys.map((y) => filas.get(y).sort((a, b) => a.transform[4] - b.transform[4]).map((i) => i.str.trim()).join('  ')).join('\n')
  }
  return salida.trim()
}

const aBase64 = (archivo) => new Promise((resolve, reject) => {
  const r = new FileReader()
  r.onload = () => resolve(String(r.result).split(',')[1] || '')
  r.onerror = () => reject(r.error)
  r.readAsDataURL(archivo)
})

// Llama a la función de la IA. Devuelve { datos } o { error } con un código: sin_clave, sesion, limite, red, ...
async function pedirIA(cuerpo) {
  const { data } = await supabase.auth.getSession()
  const token = data?.session?.access_token
  let r
  try {
    r = await fetch('/api/recobros-ia', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      body: JSON.stringify(cuerpo),
    })
  } catch {
    return { error: 'red' }
  }
  const json = await r.json().catch(() => null)
  if (!r.ok || !json) return { error: json?.error || 'no_disponible' }
  return { datos: json }
}

// ¿El PDF tiene texto? Si es una imagen escaneada, se manda el PDF a la IA para que lo lea.
const tieneTexto = (texto) => texto.replace(/---.*---/g, '').trim().length >= 60

export async function leerCotizacionConIA(archivo, texto) {
  if (tieneTexto(texto)) return pedirIA({ accion: 'leer', texto })
  if (archivo.size > MAX_PDF_BYTES) return { error: 'pdf_grande' }
  return pedirIA({ accion: 'leer', pdfBase64: await aBase64(archivo) })
}

export const redactarConceptoConIA = (datos) => pedirIA({ accion: 'concepto', ...datos })

export { tieneTexto }

// Mensaje para el usuario según el código de error.
export const MENSAJE_ERROR_IA = {
  sin_clave: 'La IA todavía no está activada en la app.',
  clave_invalida: 'La clave de la IA no es válida.',
  sesion: 'Tu sesión expiró: vuelve a iniciar sesión.',
  limite: 'La IA llegó a su límite de uso por ahora. Intenta en unos minutos.',
  rechazo: 'La IA no procesó este documento.',
  incompleta: 'La IA no devolvió un resultado completo. Intenta de nuevo.',
  pdf_grande: 'El PDF pesa demasiado para enviarlo a la IA (máximo 3 MB).',
  red: 'No hubo conexión con la IA.',
  no_disponible: 'La IA no está disponible en este momento.',
}
