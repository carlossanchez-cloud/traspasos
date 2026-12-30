import 'server-only'
import { ErrorNegocio } from '@/server/accion'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, normalize } from 'node:path'
import { randomUUID } from 'node:crypto'
import { GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

// Fotos y firmas. Por defecto en una carpeta (ARCHIVOS_DIR, un volumen en Docker); con S3_BUCKET definido, en S3
// (o cualquier servicio compatible, con S3_ENDPOINT). Las claves son rutas como "actas/LHV966/recorrido/xx.jpg".
// Nunca se sirven directo: pasan por /api/archivos (con sesion) o por el enlace publico del acta (ver ahi).

const s3 = process.env.S3_BUCKET ? new S3Client({
  region: process.env.S3_REGION ?? 'us-east-1',
  endpoint: process.env.S3_ENDPOINT || undefined,
  forcePathStyle: Boolean(process.env.S3_ENDPOINT),
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY ?? '', secretAccessKey: process.env.S3_SECRET_KEY ?? '' },
}) : null
const DIR = process.env.ARCHIVOS_DIR ?? './datos/archivos'

const TIPOS: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', pdf: 'application/pdf' }
export const MAX_BYTES = 8 * 1024 * 1024

function rutaLocal(clave: string) {
  const r = normalize(clave).replace(/^(\.\.(\/|\\|$))+/, '')
  if (r.startsWith('/') || r.includes('..')) throw new Error('Clave de archivo invalida')
  return join(/*turbopackIgnore: true*/ DIR, r)
}

const limpio = (s: string) => s.normalize('NFD').replace(/[^\w.-]+/g, '_').slice(-80)

// Guarda un archivo subido y devuelve su clave. `carpeta` sin barra final, p. ej. "actas/LHV966/recorrido".
// Con `documento`, además de imágenes acepta PDF (facturas, SOAT…) de hasta 15 MB.
export async function guardarArchivo(carpeta: string, archivo: File, opciones?: { documento?: boolean }): Promise<string> {
  const doc = opciones?.documento && archivo.type === 'application/pdf'
  if (archivo.size > (doc ? 15 : 8) * 1024 * 1024) throw new ErrorNegocio(`El archivo ${archivo.name} pasa de ${doc ? 15 : 8} MB.`)
  if (!archivo.type.startsWith('image/') && !doc) throw new ErrorNegocio(opciones?.documento ? `${archivo.name} debe ser PDF o imagen.` : `${archivo.name} no es una imagen.`)
  const clave = `${carpeta}/${Date.now()}-${randomUUID().slice(0, 8)}-${limpio(archivo.name || 'foto.jpg')}`
  const datos = Buffer.from(await archivo.arrayBuffer())
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: process.env.S3_BUCKET, Key: clave, Body: datos, ContentType: archivo.type }))
  } else {
    const ruta = rutaLocal(clave)
    await mkdir(dirname(ruta), { recursive: true })
    await writeFile(ruta, datos)
  }
  return clave
}

export async function leerArchivo(clave: string): Promise<{ datos: Uint8Array; tipo: string } | null> {
  const tipo = TIPOS[clave.split('.').pop()?.toLowerCase() ?? ''] ?? 'application/octet-stream'
  try {
    if (s3) {
      const r = await s3.send(new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: clave }))
      return { datos: await r.Body!.transformToByteArray(), tipo: r.ContentType ?? tipo }
    }
    return { datos: await readFile(rutaLocal(clave)), tipo }
  } catch {
    return null
  }
}

export { urlArchivo } from '@/lib/urls'
