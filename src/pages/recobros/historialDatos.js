import { supabase } from '../../lib/supabaseClient'
import { FALTA_SQL_HISTORIAL, rutaPdf } from '../../lib/historialRecobros'

// Llamadas a Supabase del historial de recobros (paso SQL 32). Cada función devuelve { ... } o { error, faltaSql }.

const fallo = (error) => ({ error: error?.message || String(error), faltaSql: FALTA_SQL_HISTORIAL.test(error?.message || '') })

// Sube el PDF y registra la versión. Devuelve el N.º del informe (el de su primera versión) y la versión.
export async function guardarEnHistorial({ tipo, informeId, placa, cliente, proveedor, valorTotal, datos, pdf, autor }) {
  const previas = await supabase.from('recobro_informes').select('numero, created_at').eq('informe_id', informeId).order('created_at')
  if (previas.error) return fallo(previas.error)
  const ruta = rutaPdf({ tipo, informeId, placa })
  const subida = await supabase.storage.from('recobros').upload(ruta, pdf, { contentType: 'application/pdf', upsert: false })
  if (subida.error) return fallo(subida.error)
  const { data, error } = await supabase.from('recobro_informes').insert({
    informe_id: informeId, tipo, placa: placa || null, cliente: cliente || null, proveedor: proveedor || null,
    valor_total: Math.round(valorTotal || 0), datos, pdf_path: ruta,
    creado_por_nombre: autor?.nombre || null, creado_por_email: autor?.correo || null,
  }).select('numero').single()
  if (error) return fallo(error)
  const filas = previas.data || []
  return { numero: filas.length ? filas[0].numero : data.numero, version: filas.length + 1 }
}

export async function cargarHistorial(tipo) {
  const { data, error } = await supabase.from('recobro_informes')
    .select('id, numero, informe_id, tipo, placa, cliente, proveedor, valor_total, datos, pdf_path, creado_por_nombre, creado_por_email, created_at')
    .eq('tipo', tipo).order('created_at', { ascending: false })
  return error ? fallo(error) : { filas: data || [] }
}

// Solo lo necesario para contar informes en la portada de cada tipo.
export async function contarHistorial(tipo) {
  const { data, error } = await supabase.from('recobro_informes').select('informe_id').eq('tipo', tipo)
  return error ? fallo(error) : { filas: data || [] }
}

export async function descargarPdfGuardado(ruta, nombre) {
  const { data, error } = await supabase.storage.from('recobros').download(ruta)
  if (error) return fallo(error)
  const url = URL.createObjectURL(data.type === 'application/pdf' ? data : new Blob([data], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return {}
}
