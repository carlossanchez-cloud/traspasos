import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../lib/AuthProvider'
import { Icon } from '../lib/icons'
import { formatDate, formatKM, todayISO } from '../lib/format'
import { guardarPdf } from '../lib/pdf'
import { useToast } from '../lib/useToast'
import { emptyChecklist, conResumen, novedadesConFoto, FOTOS_RECORRIDO } from '../lib/actaChecklist'
import { numActa, tipoActa, tipoActaFrase, agruparActas, entregaAbierta, puedeEliminarActa, actasIncompletas } from '../lib/ciclosActas'
import { avisarPendientes } from '../lib/usePendientes'
import { publicActaUrl, waShareUrl, gmailShareUrl } from '../lib/shareLink'
import Modal from '../components/Modal'
import Toast from '../components/Toast'
import Row from '../components/Row'
import SignaturePad from '../components/SignaturePad'
import ActaPhotos from '../components/ActaPhotos'
import ChecklistView from '../components/ChecklistView'
import ActaDocumento from '../components/ActaDocumento'
import PhotoPicker from '../components/PhotoPicker'
import ChecklistEditor from '../components/ChecklistEditor'
import { checklistDesde } from '../lib/estadoActual'
import FotoRecorrido from '../components/FotoRecorrido'
import Spinner, { ButtonSpinner } from '../components/Spinner'

// Las URLs firmadas que ve el cliente en el enlace duran 90 dias.
const LINK_PUBLICO_SEGUNDOS = 90 * 24 * 3600

const EMPTY = { tipo: 'Entrega', placa: '', acta_entrega_id: '', fecha: todayISO(), cliente: '', conductor: '', kilometraje: '', nivel_combustible: 'Lleno', observaciones: '' }

export default function Actas() {
  const { puedeEditar, isAdmin } = useAuth()
  const { toast, notify, clear } = useToast()
  const [placas, setPlacas] = useState([])
  const [vehiculos, setVehiculos] = useState([])
  const [params, setParams] = useSearchParams()
  const [todasActas, setActas] = useState([])
  // Las eliminadas no cuentan para el ciclo entrega -> recibido; solo se ven en el filtro "Eliminadas".
  const actas = todasActas.filter((a) => !a.eliminada_en)
  const eliminadas = todasActas.filter((a) => a.eliminada_en)
  const [eliminando, setEliminando] = useState(null) // { acta, motivo, enviando }
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [checklist, setChecklist] = useState(emptyChecklist())
  const [baseEstado, setBaseEstado] = useState(null) // fecha del estado actual del que arranco el checklist
  const [fotos, setFotos] = useState([])
  const [fotosRecorrido, setFotosRecorrido] = useState({}) // FOTOS_RECORRIDO key -> File
  const [fotosNovedad, setFotosNovedad] = useState({}) // fotoKey(item, parte) -> File
  const [firma, setFirma] = useState(null)
  const [saving, setSaving] = useState(false)
  const [viewing, setViewing] = useState(null)
  const [compartiendo, setCompartiendo] = useState(null)
  const [filtro, setFiltro] = useState('pendientes') // pendientes | completas | todas
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const pdfRef = useRef(null)

  const load = async () => {
    setLoading(true)
    const [{ data: v }, { data: a }] = await Promise.all([
      supabase.from('vehicles').select('placa, modelo, estado, cliente, admin_flota, fecha_inicio, fecha_fin, fecha_estado').order('placa'),
      // Se traen mas actas que antes (30) para poder emparejar cada entrega con su recibido.
      supabase.from('actas').select('*').order('created_at', { ascending: false }).limit(300),
    ])
    setPlacas((v || []).map((r) => r.placa))
    setVehiculos(v || [])
    setActas(a || [])
    setLoading(false)
  }
  useEffect(() => { load() }, [])

  // Al elegir tipo o placa, un Recibido queda apuntando a la entrega abierta de esa placa y toma de ella el
  // cliente y el conductor (se pueden cambiar).
  const conCiclo = (f) => {
    if (f.tipo !== 'Recibido') return { ...f, acta_entrega_id: '' }
    const e = entregaAbierta(actas, f.placa)
    return e ? { ...f, acta_entrega_id: e.id, cliente: f.cliente || e.cliente || '', conductor: f.conductor || e.conductor || '' } : { ...f, acta_entrega_id: '' }
  }
  const openCreate = (preset = {}) => {
    // "Nueva acta" siempre es Entregado al cliente; el recibido solo nace del boton de su entrega, con su placa.
    const libre = placas.find((p) => !entregaAbierta(actas, p)) || placas[0] || ''
    setForm(conCiclo({ ...EMPTY, placa: libre, ...preset }))
    setChecklist(emptyChecklist())
    setFotos([]); setFotosRecorrido({}); setFotosNovedad({}); setFirma(null); setExpanded({})
    setCreating(true)
  }

  // Al confirmar una asignacion el vehiculo queda En proceso de entrega: su acta de entrega queda lista para
  // llenar aqui (y desde Flota con ?entrega=PLACA), con placa y cliente ya puestos. Junto con las actas sin
  // firma del cliente son las actas incompletas (el numero rojo de "Actas" en el menu).
  const incompletas = actasIncompletas(vehiculos, actas)
  const llenarEntrega = (v) => openCreate({ tipo: 'Entrega', placa: v.placa, cliente: v.cliente || '' })
  const placaParam = params.get('entrega')
  useEffect(() => {
    if (!placaParam || loading || !puedeEditar) return
    const v = vehiculos.find((x) => x.placa === placaParam)
    if (v) llenarEntrega(v)
    setParams({}, { replace: true })
  }, [placaParam, loading]) // eslint-disable-line react-hooks/exhaustive-deps

  // El acta de entrega arranca con el checklist del estado actual del vehiculo (Ficha, paso SQL 31): el gestor
  // confirma o corrige en vez de marcar todo desde cero. Si no hay estado actual, arranca todo en Bueno.
  useEffect(() => {
    if (!creating || form.tipo !== 'Entrega' || !form.placa) return undefined
    let vigente = true
    supabase.from('vehiculo_estados').select('checklist, created_at').eq('placa', form.placa)
      .order('created_at', { ascending: false }).limit(1)
      .then(({ data }) => {
        if (!vigente) return
        const e = data?.[0]
        setChecklist(e ? checklistDesde(e.checklist) : emptyChecklist())
        setBaseEstado(e ? e.created_at : null)
      })
    return () => { vigente = false }
  }, [creating, form.tipo, form.placa])

  const set = (k) => (e) => setForm((f) => (k === 'tipo' || k === 'placa' ? conCiclo({ ...f, [k]: e.target.value }) : { ...f, [k]: e.target.value }))
  const setParte = (item, parte, field, value) => setChecklist((c) => ({
    ...c, [item]: { ...c[item], partes: { ...c[item].partes, [parte]: { ...c[item].partes[parte], [field]: value } } },
  }))
  const [expanded, setExpanded] = useState({})

  // Bucket 'actas' es privado (fotos de vehiculos/clientes) -> se guarda el PATH, no una URL publica.
  // Para mostrar una foto despues: supabase.storage.from('actas').createSignedUrl(path, 3600).
  const uploadFiles = async (files, prefix) => {
    const paths = []
    for (const file of files) {
      const path = `${prefix}/${Date.now()}-${file.name}`
      const { error } = await supabase.storage.from('actas').upload(path, file)
      if (error) throw error
      paths.push(path)
    }
    return paths
  }

  const guardar = async () => {
    if (!form.placa || !form.cliente) { notify('Placa y cliente son obligatorios.', 'error'); return }
    const abierta = entregaAbierta(actas, form.placa)
    if (form.tipo === 'Entrega' && abierta) {
      notify(`La placa ${form.placa} tiene el acta entregado al cliente ${numActa(abierta)} sin acta recibido por Rentandes. Primero haz el recibido por Rentandes.`, 'error')
      return
    }
    const faltanRecorrido = FOTOS_RECORRIDO.filter((f) => !fotosRecorrido[f.key])
    if (faltanRecorrido.length) {
      notify(`Faltan fotos del recorrido: ${faltanRecorrido.map((f) => f.label).join(', ')}.`, 'error')
      return
    }
    const novedades = novedadesConFoto(checklist)
    const sinFoto = novedades.filter((n) => !fotosNovedad[n.key])
    if (sinFoto.length) {
      notify(`Falta la foto de: ${sinFoto.map((n) => n.parte).join(', ')}.`, 'error')
      return
    }
    if (!firma) { notify('Falta la firma del gestor de flota.', 'error'); return }
    setSaving(true)
    try {
      // Las del recorrido van primero en fotos_urls (asi el conteo y la galeria las incluyen) y ademas
      // quedan en checklist.fotos_recorrido con su nombre, para mostrarlas rotuladas en el detalle.
      const fotos_recorrido = {}
      for (const f of FOTOS_RECORRIDO) fotos_recorrido[f.key] = (await uploadFiles([fotosRecorrido[f.key]], `${form.placa}/recorrido`))[0]
      const adicionales = fotos.length ? await uploadFiles(fotos, `${form.placa}/fotos`) : []
      const fotos_urls = [...Object.values(fotos_recorrido), ...adicionales]
      const firma_url = firma ? (await uploadFiles([firma], `${form.placa}/firma`))[0] : null
      // Cada foto de novedad se guarda dentro de su parte (partes[parte].foto = path en storage).
      const conFotos = structuredClone(checklist)
      for (const n of novedades) {
        conFotos[n.item].partes[n.parte].foto = (await uploadFiles([fotosNovedad[n.key]], `${form.placa}/novedades`))[0]
      }
      // El cliente abre el enlace sin sesion y no puede leer el bucket privado: se le dejan URLs firmadas
      // (generadas aqui, por el gestor que si tiene acceso) de las fotos y de la firma del gestor.
      const publicas = [
        ...FOTOS_RECORRIDO.map((f) => ({ label: f.label, path: fotos_recorrido[f.key] })),
        ...novedades.map((n) => ({ label: `${n.parte} — ${n.estado}${n.obs ? `: ${n.obs}` : ''}`, path: conFotos[n.item].partes[n.parte].foto })),
        ...adicionales.map((path, i) => ({ label: `Foto adicional ${i + 1}`, path })),
      ]
      const { data: firmadas, error: errFirmadas } = await supabase.storage.from('actas')
        .createSignedUrls([...publicas.map((p) => p.path), firma_url], LINK_PUBLICO_SEGUNDOS)
      if (errFirmadas) throw errFirmadas
      const fotos_publicas = publicas.map((p, i) => ({ label: p.label, url: firmadas[i].signedUrl }))
      const firma_gestor_publica = firmadas[publicas.length].signedUrl
      const { acta_entrega_id, ...datos } = form
      const entregaId = form.tipo === 'Recibido' ? acta_entrega_id || null : null
      const fila = {
        ...datos, kilometraje: form.kilometraje ? Number(form.kilometraje) : null,
        // La entrega que cierra un Recibido tambien queda en el checklist: asi el ciclo se ve aunque el
        // proyecto de Supabase todavia no tenga la columna acta_entrega_id (paso SQL 21), y ese paso la
        // copia a la columna al correrlo. El consecutivo lo pone la base de datos.
        checklist: { ...conResumen(conFotos), fotos_recorrido, fotos_publicas, firma_gestor_publica, ...(entregaId ? { acta_entrega_id: entregaId } : {}) },
        fotos_urls, firma_url,
      }
      let { error } = await supabase.from('actas').insert(form.tipo === 'Recibido' ? { ...fila, acta_entrega_id: entregaId } : fila)
      if (error && form.tipo === 'Recibido' && /acta_entrega_id/.test(error.message)) {
        ;({ error } = await supabase.from('actas').insert(fila))
      }
      if (error) throw error
      notify('Acta guardada. Ya puedes enviarla al cliente para su firma.', 'success')
      setCreating(false)
      load()
      avisarPendientes()
    } catch (err) {
      notify('Error guardando acta: ' + err.message, 'error')
    }
    setSaving(false)
  }

  // PDF: se dibuja el acta como documento (ActaDocumento) fuera de la pantalla, se espera a que carguen sus
  // fotos y firmas, y se captura en hojas tamaño carta con margenes. Antes se capturaba el modal tal cual: la
  // primera descarga salia sin fotos (aun cargando) y recortada, y sin logo ni placa.
  const [pdfActa, setPdfActa] = useState(null)
  const downloadPDF = async () => {
    setExporting(true)
    try {
      const { data: vehiculo } = await supabase.from('vehicles').select('placa, modelo, ciudad').eq('placa', viewing.placa).maybeSingle()
      const idEntrega = viewing.acta_entrega_id || viewing.checklist?.acta_entrega_id
      let listo
      const cargado = new Promise((r) => { listo = r })
      setPdfActa({ acta: viewing, vehiculo, entrega: todasActas.find((a) => a.id === idEntrega) || null, listo })
      await cargado
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const tipo = viewing.tipo === 'Entrega' ? 'Entregado_al_cliente' : 'Recibido_por_Rentandes'
      await guardarPdf(pdfRef.current, `Acta_${tipo}_${viewing.placa}_${numActa(viewing).replace(/\D/g, '') || viewing.fecha}.pdf`)
    } catch (err) {
      notify('No se pudo generar el PDF: ' + err.message, 'error')
    } finally {
      setPdfActa(null)
      setExporting(false)
    }
  }

  // Eliminar no borra el acta: la marca como eliminada con fecha, quien y motivo (paso SQL 25).
  const eliminar = async () => {
    if (!eliminando.motivo.trim()) { notify('Escribe el motivo de la eliminación.', 'error'); return }
    setEliminando((e) => ({ ...e, enviando: true }))
    const { error } = await supabase.rpc('eliminar_acta', { p_acta_id: eliminando.acta.id, p_motivo: eliminando.motivo.trim() })
    if (error) {
      const falta = /eliminar_acta|schema cache|could not find/i.test(error.message)
      notify(falta ? 'Falta un ajuste en la base de datos (paso SQL 25, pendiente de Carlos).' : error.message, 'error')
      setEliminando((e) => ({ ...e, enviando: false }))
      return
    }
    notify(`${numActa(eliminando.acta)} eliminada. Queda en el filtro Eliminadas.`, 'success')
    setEliminando(null)
    setViewing(null)
    load()
    avisarPendientes()
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-black text-slate-800">Actas del vehículo</h1>
          <p className="text-sm text-slate-500">Entregado al cliente y recibido por Rentandes.</p>
        </div>
        {puedeEditar && (
          <button onClick={() => openCreate()} className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-4 py-2 rounded-lg">
            <Icon name="Plus" className="w-4 h-4" /> Nueva acta
          </button>
        )}
      </div>

      {!loading && incompletas.total > 0 && (
        <section aria-label="Actas incompletas" className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/60 p-4">
          <div className="flex items-center gap-2">
            <span className="min-w-6 h-6 px-1.5 rounded-full bg-red-600 text-white text-xs font-black grid place-items-center">{incompletas.total}</span>
            <h2 className="text-sm font-black text-slate-800">Actas incompletas</h2>
          </div>
          <p className="text-xs text-slate-600 mt-1 mb-3">Para hacerles seguimiento: entregas de vehículos ya asignados que falta llenar y actas que el cliente todavía no firma.</p>
          {incompletas.porHacer.length > 0 && <>
            <p className="text-xs font-bold text-slate-500 uppercase mb-2">Falta llenar el acta de entrega ({incompletas.porHacer.length})</p>
            <div className="flex flex-col gap-2 mb-3">
              {incompletas.porHacer.map((v) => (
                <div key={v.placa} className="bg-white border-2 border-dashed border-amber-300 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 text-sm">
                      <span className="font-mono">{v.placa}</span> · {v.cliente || 'Cliente sin nombre'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {v.modelo} · asignado{v.admin_flota ? ` por solicitud de ${v.admin_flota}` : ''}{v.fecha_inicio ? ` · desde ${formatDate(v.fecha_inicio)}` : ''}
                    </p>
                  </div>
                  {puedeEditar ? (
                    <button onClick={() => llenarEntrega(v)} className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white">
                      Llenar acta de entrega
                    </button>
                  ) : (
                    <span className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">Pendiente acta de entrega</span>
                  )}
                </div>
              ))}
            </div>
          </>}
          {incompletas.sinFirma.length > 0 && <>
            <p className="text-xs font-bold text-slate-500 uppercase mb-2">Falta la firma del cliente ({incompletas.sinFirma.length})</p>
            <div className="flex flex-col gap-2">
              {incompletas.sinFirma.map((a) => (
                <div key={a.id} className="bg-white border border-amber-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <button onClick={() => setViewing(a)} className="text-left min-w-0">
                    <p className="font-bold text-slate-800 text-sm">
                      <span className="font-mono">{a.placa}</span> · {tipoActa(a)} · {a.cliente}
                    </p>
                    <p className="text-xs text-slate-500">
                      <span className="font-mono">{numActa(a)}</span> · guardada el {formatDate(a.fecha)} · <span className="font-semibold text-amber-700">{esperando(a.created_at)}</span>
                    </p>
                  </button>
                  <div className="shrink-0 flex gap-2">
                    <button onClick={() => setViewing(a)} className="text-xs font-bold px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">Ver</button>
                    {puedeEditar && (
                      <button onClick={() => setCompartiendo(a)} className="text-xs font-bold px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white">Enviar para firma</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>}
        </section>
      )}

      {loading ? (
        <Spinner label="Cargando actas..." />
      ) : todasActas.length === 0 ? (
        <p className="text-sm text-slate-400 py-10 text-center">Sin actas registradas todavía.</p>
      ) : (
        <ListaCiclos actas={actas} eliminadas={eliminadas} filtro={filtro} setFiltro={setFiltro}
          onVer={setViewing} onEnviar={puedeEditar ? setCompartiendo : null}
          onRecibir={puedeEditar ? (e) => openCreate({ tipo: 'Recibido', placa: e.placa }) : null}
          onEliminar={isAdmin ? (a) => setEliminando({ acta: a, motivo: '', enviando: false }) : null} />
      )}

      {creating && (
        <Modal title={`Nueva acta: ${tipoActa(form)}`} onClose={() => setCreating(false)} wide conEscape={false}>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Tipo">
              <p className={`${inputCls} bg-slate-100 text-slate-700 font-bold normal-case`}>{tipoActa(form)}</p>
            </Field>
            <Field label="Placa del vehículo (solo sustitutos registrados)">
              {form.tipo === 'Recibido' ? (
                <p className={`${inputCls} bg-slate-100 text-slate-700 font-bold font-mono`}>{form.placa}</p>
              ) : (
                <select value={form.placa} onChange={set('placa')} className={inputCls}>
                  {placas.map((p) => {
                    const abierta = entregaAbierta(actas, p)
                    return <option key={p} value={p} disabled={!!abierta}>{abierta ? `${p} — pendiente de recibir` : p}</option>
                  })}
                </select>
              )}
            </Field>
            <AvisoCiclo form={form} abierta={entregaAbierta(actas, form.placa)} />
            <Field label="Cliente"><input value={form.cliente} onChange={set('cliente')} className={inputCls} /></Field>
            <Field label="Conductor"><input value={form.conductor} onChange={set('conductor')} className={inputCls} /></Field>
            <Field label="Fecha"><input type="date" value={form.fecha} onChange={set('fecha')} className={inputCls} /></Field>
            <Field label="Kilometraje"><input type="number" value={form.kilometraje} onChange={set('kilometraje')} className={inputCls} /></Field>
            <Field label="Nivel de combustible">
              <select value={form.nivel_combustible} onChange={set('nivel_combustible')} className={inputCls}>
                {['Lleno', '3/4', '1/2', '1/4', 'Reserva'].map((n) => <option key={n}>{n}</option>)}
              </select>
            </Field>
          </div>

          <div className="mt-4">
            <p className="text-xs font-bold text-slate-500 uppercase mb-2">Checklist</p>
            {form.tipo === 'Entrega' && baseEstado && (
              <p className="text-xs rounded-lg px-3 py-2 mb-2 bg-sky-50 text-sky-800 border border-sky-200">
                Arranca con el <strong>estado actual</strong> del vehículo del {formatDate(baseEstado.slice(0, 10))} (Ficha). Confirma o corrige lo que cambió.
              </p>
            )}
            <ChecklistEditor checklist={checklist} setParte={setParte} expanded={expanded} setExpanded={setExpanded} />
          </div>

          <div className="mt-4">
            <p className="text-xs font-bold text-slate-500 uppercase mb-2">Fotos del recorrido (obligatorias)</p>
            <FotoRecorrido fotos={fotosRecorrido} setFotos={setFotosRecorrido} onError={(msg) => notify(msg, 'error')} />
          </div>

          {novedadesConFoto(checklist).length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Fotos de las novedades (obligatorias)</p>
              <div className="flex flex-col gap-2">
                {novedadesConFoto(checklist).map((n) => {
                  const file = fotosNovedad[n.key]
                  return (
                    <div key={n.key} className={`rounded-lg border p-3 ${file ? 'border-emerald-300 bg-emerald-50' : 'border-amber-300 bg-amber-50'}`}>
                      <p className="text-sm text-slate-800 mb-2">
                        {file ? '✓ ' : ''}Por favor, toma una foto de <strong>{n.parte}</strong>
                        <span className="text-slate-500"> ({n.item})</span>
                        {n.obs ? <>, que presenta: <strong>{n.obs}</strong></> : <>, marcado como <strong>{n.estado}</strong></>}.
                      </p>
                      <PhotoPicker single fotos={file ? [file] : []}
                        onChange={(fs) => setFotosNovedad((m) => ({ ...m, [n.key]: fs[0] }))}
                        onError={(msg) => notify(msg, 'error')} />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="mt-4">
            <p className="text-xs font-bold text-slate-500 uppercase mb-2">Fotos adicionales (opcional, max 8MB c/u)</p>
            <PhotoPicker fotos={fotos} onChange={setFotos} onError={(msg) => notify(msg, 'error')} />
          </div>
          <div className="mt-4">
            <p className="text-xs font-bold text-slate-500 uppercase mb-1">Firma del gestor de flota</p>
            <SignaturePad onChange={setFirma} />
          </div>
          <div className="mt-2">
            <Field label="Observaciones generales"><textarea value={form.observaciones} onChange={set('observaciones')} rows={2} className={inputCls} /></Field>
          </div>

          <div className="flex justify-end mt-5 pt-4 border-t border-slate-100">
            <button onClick={guardar} disabled={saving} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-5 py-2 rounded-lg disabled:opacity-50">
              {saving && <ButtonSpinner />}
              {saving ? 'Guardando...' : 'Guardar acta'}
            </button>
          </div>
        </Modal>
      )}

      {viewing && (
        <Modal title={`${numActa(viewing)} — ${viewing.placa} — ${tipoActa(viewing)} — ${formatDate(viewing.fecha)}`} onClose={() => setViewing(null)}>
          <div className="bg-white">
            {viewing.eliminada_en && <AvisoEliminada acta={viewing} />}
            <div className="flex items-center justify-between mb-1">
              <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${viewing.bloqueada ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                {viewing.bloqueada ? 'Firmada por el cliente' : 'Pendiente de firma del cliente'}
              </span>
            </div>
            <Row label="Cliente" value={viewing.cliente} />
            <Row label="Conductor" value={viewing.conductor || '-'} />
            <Row label="Kilometraje" value={viewing.kilometraje ? formatKM(viewing.kilometraje) : '-'} />
            <Row label="Combustible" value={viewing.nivel_combustible} />
            <div className="mt-4">
              <p className="text-xs font-bold text-slate-500 uppercase mb-2">Checklist</p>
              <ChecklistView checklist={viewing.checklist} />
            </div>
            {viewing.observaciones && (
              <p className="text-sm text-slate-600 mt-4"><strong>Observaciones del gestor:</strong> {viewing.observaciones}</p>
            )}
            {viewing.bloqueada && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase mb-1">Firmado por el cliente</p>
                <Row label="Nombre" value={viewing.nombre_cliente || '-'} />
                {viewing.observaciones_cliente && <p className="text-sm text-slate-600 mt-1">{viewing.observaciones_cliente}</p>}
              </div>
            )}
            <div className="mt-4">
              <ActaPhotos acta={viewing} />
            </div>
          </div>

          {!viewing.bloqueada && !viewing.eliminada_en && puedeEditar && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <EnviarFirma acta={viewing} notify={notify} />
            </div>
          )}

          <div className="flex justify-between gap-2 mt-5 pt-4 border-t border-slate-100">
            {isAdmin && puedeEliminarActa(viewing, actas) ? (
              <button onClick={() => setEliminando({ acta: viewing, motivo: '', enviando: false })}
                className="flex items-center gap-2 text-red-700 border border-red-200 hover:bg-red-50 text-sm font-bold px-4 py-2 rounded-lg">
                <Icon name="Trash2" className="w-4 h-4" /> Eliminar acta
              </button>
            ) : <span />}
            <button onClick={downloadPDF} disabled={exporting} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold px-4 py-2 rounded-lg disabled:opacity-50">
              {exporting ? <ButtonSpinner /> : <Icon name="Download" className="w-4 h-4" />}
              {exporting ? 'Generando...' : 'Descargar PDF'}
            </button>
          </div>
        </Modal>
      )}

      {eliminando && (
        <Modal title={`Eliminar ${numActa(eliminando.acta)} — ${eliminando.acta.placa}`} onClose={() => !eliminando.enviando && setEliminando(null)}>
          <p className="text-sm text-slate-600">
            El acta {tipoActaFrase(eliminando.acta)} {numActa(eliminando.acta)} sale de la lista y su enlace de firma deja de
            funcionar. No se borra: queda en el filtro <strong>Eliminadas</strong> con la fecha, tu correo y el motivo.
          </p>
          <div className="mt-3">
            <Field label="Motivo (obligatorio)">
              <textarea value={eliminando.motivo} onChange={(e) => setEliminando((x) => ({ ...x, motivo: e.target.value }))} rows={3}
                placeholder="Ej.: se creó con la placa equivocada" className={inputCls} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => setEliminando(null)} disabled={eliminando.enviando} className="text-sm font-bold px-4 py-2 rounded-lg border border-slate-300 text-slate-700">Cancelar</button>
            <button onClick={eliminar} disabled={eliminando.enviando} className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold px-4 py-2 rounded-lg disabled:opacity-50">
              {eliminando.enviando && <ButtonSpinner />} Eliminar acta
            </button>
          </div>
        </Modal>
      )}

      {pdfActa && (
        // Fuera de la pantalla: solo existe mientras se genera el PDF.
        <div aria-hidden="true" style={{ position: 'fixed', left: -10000, top: 0 }}>
          <div ref={pdfRef}><ActaDocumento acta={pdfActa.acta} vehiculo={pdfActa.vehiculo} entrega={pdfActa.entrega} onCargado={pdfActa.listo} /></div>
        </div>
      )}

      {compartiendo && (
        <Modal title={`Enviar para firma — ${numActa(compartiendo)} — ${compartiendo.placa}`} onClose={() => setCompartiendo(null)}>
          <EnviarFirma acta={compartiendo} notify={notify} />
        </Modal>
      )}

      <Toast {...toast} onClose={clear} />
    </div>
  )
}

// Lo que se le dice al gestor sobre el ciclo al elegir tipo y placa (la base de datos lo vuelve a validar).
function AvisoCiclo({ form, abierta }) {
  if (form.tipo === 'Entrega' && abierta) {
    return (
      <p className="sm:col-span-2 text-xs rounded-lg px-3 py-2 bg-red-50 text-red-700 border border-red-200">
        Esta placa tiene el acta entregado al cliente <strong>{numActa(abierta)}</strong> del {formatDate(abierta.fecha)} ({abierta.cliente})
        sin acta recibido por Rentandes. No se puede entregar de nuevo hasta recibirla: usa el botón «Crear acta recibido por Rentandes» de la lista.
      </p>
    )
  }
  if (form.tipo === 'Recibido') {
    return abierta ? (
      <p className="sm:col-span-2 text-xs rounded-lg px-3 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200">
        Esta acta cierra el acta entregado al cliente <strong>{numActa(abierta)}</strong> del {formatDate(abierta.fecha)} ({abierta.cliente}).
      </p>
    ) : (
      <p className="sm:col-span-2 text-xs rounded-lg px-3 py-2 bg-amber-50 text-amber-800 border border-amber-200">
        Esta placa no tiene un acta entregado al cliente abierta en la app. Esta acta quedará sin ella (vehículo entregado antes de usar la app).
      </p>
    )
  }
  return null
}

// Actas agrupadas por ciclo: cada Entrega con su Recibido debajo (o el aviso de que falta), y aparte los
// Recibido que no tienen Entrega en la app.
function ListaCiclos({ actas, eliminadas, filtro, setFiltro, onVer, onEnviar, onRecibir, onEliminar }) {
  const elim = (a) => (onEliminar && puedeEliminarActa(a, actas) ? onEliminar : null)
  const { ciclos, sueltas } = agruparActas(actas)
  const pendientes = ciclos.filter((c) => !c.recibido)
  const completas = ciclos.filter((c) => c.recibido)
  const visibles = filtro === 'pendientes' ? pendientes : filtro === 'completas' ? completas : ciclos
  const tab = (key, label, n) => (
    <button onClick={() => setFiltro(key)}
      className={`text-xs font-bold px-3 py-1.5 rounded-full border ${filtro === key ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200'}`}>
      {label} ({n})
    </button>
  )
  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-3">
        {tab('pendientes', 'Pendientes por recibir', pendientes.length)}
        {tab('completas', 'Entregado y recibido', completas.length)}
        {tab('todas', 'Todas', ciclos.length)}
        {tab('eliminadas', 'Eliminadas', eliminadas.length)}
      </div>
      {filtro === 'eliminadas' ? (
        eliminadas.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">No hay actas eliminadas.</p> : (
          <div className="flex flex-col gap-2">
            {eliminadas.map((a) => (
              <div key={a.id} className="bg-slate-50 border border-slate-200 rounded-xl overflow-hidden opacity-60">
                <FilaActa acta={a} onVer={onVer} conPlaca />
              </div>
            ))}
          </div>
        )
      ) : <>
      {visibles.length === 0 && <p className="text-sm text-slate-400 py-6 text-center">No hay actas en este grupo.</p>}
      <div className="flex flex-col gap-3">
        {visibles.map(({ entrega, recibido }) => (
          <div key={entrega.id} className={`bg-white border rounded-xl overflow-hidden ${recibido ? 'border-emerald-200' : 'border-amber-200'}`}>
            <div className={`flex items-center justify-between px-4 py-2 text-xs font-bold ${recibido ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>
              <span className="font-mono text-sm">{entrega.placa}</span>
              <span>{recibido ? '✓ Entregado y recibido' : 'Pendiente: recibido por Rentandes'}</span>
            </div>
            <FilaActa acta={entrega} onVer={onVer} onEnviar={onEnviar} onEliminar={elim(entrega)} />
            {recibido ? (
              <div className="border-t border-slate-100"><FilaActa acta={recibido} onVer={onVer} onEnviar={onEnviar} onEliminar={elim(recibido)} /></div>
            ) : onRecibir && (
              <div className="border-t border-slate-100 px-4 py-3 flex justify-end">
                <button onClick={() => onRecibir(entrega)}
                  className="text-xs font-bold px-3 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50">
                  + Crear acta recibido por Rentandes
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      {filtro === 'todas' && sueltas.length > 0 && (
        <div className="mt-6">
          <p className="text-xs font-bold text-slate-500 uppercase mb-2">Recibidos por Rentandes sin acta entregado al cliente en la app ({sueltas.length})</p>
          <div className="flex flex-col gap-2">
            {sueltas.map((r) => (
              <div key={r.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden"><FilaActa acta={r} onVer={onVer} onEnviar={onEnviar} onEliminar={elim(r)} conPlaca /></div>
            ))}
          </div>
        </div>
      )}
      </>}
    </div>
  )
}

// Cuanto lleva un acta esperando la firma del cliente.
function esperando(creada) {
  const dias = creada ? Math.floor((Date.now() - new Date(creada).getTime()) / 86400000) : null
  if (dias == null || dias < 0) return 'sin firma'
  return dias === 0 ? 'sin firma desde hoy' : dias === 1 ? 'sin firma desde ayer' : `sin firma hace ${dias} días`
}

function AvisoEliminada({ acta }) {
  return (
    <p className="mb-3 text-xs rounded-lg px-3 py-2 bg-slate-100 text-slate-700 border border-slate-300">
      <strong>Acta eliminada</strong> el {formatDate(acta.eliminada_en.slice(0, 10))}{acta.eliminada_por_email ? ` por ${acta.eliminada_por_email}` : ''}.
      {' '}Motivo: {acta.motivo_eliminacion || '—'}
    </p>
  )
}

function FilaActa({ acta, onVer, onEnviar, onEliminar, conPlaca }) {
  return (
    <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <button onClick={() => onVer(acta)} className="text-left flex-1 min-w-0">
        <p className="font-bold text-slate-800 text-sm">
          <span className="font-mono">{numActa(acta)}</span> · {tipoActa(acta)}{conPlaca ? <> · <span className="font-mono">{acta.placa}</span></> : null} · {acta.cliente}
        </p>
        <p className="text-xs text-slate-500">{formatDate(acta.fecha)} · {acta.conductor || 'sin conductor registrado'} · {acta.fotos_urls?.length || 0} foto(s)</p>
        {acta.eliminada_en && (
          <p className="text-xs text-slate-500 mt-0.5">Motivo: {acta.motivo_eliminacion || '—'}{acta.eliminada_por_email ? ` · ${acta.eliminada_por_email}` : ''}</p>
        )}
      </button>
      {acta.eliminada_en ? (
        <span className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-slate-200 text-slate-600 border border-slate-300">
          Eliminada el {formatDate(acta.eliminada_en.slice(0, 10))}
        </span>
      ) : acta.bloqueada ? (
        <button onClick={() => onVer(acta)}
          className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
          ✓ Firmada por el cliente
        </button>
      ) : onEnviar ? (
        <button onClick={() => onEnviar(acta)}
          className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white">
          Enviar para firma del cliente
        </button>
      ) : (
        // Lector: ve el estado, pero no puede enviar el enlace.
        <span className="shrink-0 text-xs font-bold px-3 py-2 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
          Pendiente de firma del cliente
        </span>
      )}
      {onEliminar && (
        <button onClick={() => onEliminar(acta)} title="Eliminar acta"
          className="shrink-0 self-start sm:self-auto flex items-center gap-1.5 text-xs font-bold px-3 py-2 rounded-lg border border-red-200 text-red-700 hover:bg-red-50">
          <Icon name="Trash2" className="w-4 h-4" /> Eliminar
        </button>
      )}
    </div>
  )
}

// Enlace para que el cliente firme: lo abre sin iniciar sesion, ve el acta y las fotos sin poder
// editarlas, y solo agrega su nombre, observaciones, fotos opcionales y su firma.
function EnviarFirma({ acta, notify }) {
  const url = publicActaUrl(acta.id)
  const texto = `Acta ${tipoActaFrase(acta)} de ${acta.placa}, por favor revisa y firma:`
  const btn = 'flex-1 text-center text-sm font-bold px-3 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
  return (
    <div>
      <p className="text-xs font-bold text-slate-500 uppercase mb-2">Enviar para firma del cliente</p>
      <p className="text-xs text-slate-500 mb-3">
        El cliente abre este enlace sin iniciar sesión, ve el acta con todas las fotos (sin poder editarla) y solo
        agrega su nombre, observaciones, fotos si quiere, y su firma.
      </p>
      <div className="flex flex-wrap gap-2">
        <a href={waShareUrl(url, texto)} target="_blank" rel="noreferrer" className={btn}>WhatsApp</a>
        <a href={gmailShareUrl(url, `Acta ${acta.placa}`, texto)} target="_blank" rel="noreferrer" className={btn}>Gmail</a>
        <button className={btn} onClick={async () => {
          try {
            await navigator.clipboard.writeText(url)
            notify('Enlace copiado.', 'success')
          } catch {
            notify('No se pudo copiar automáticamente: ' + url, 'error')
          }
        }}>Copiar enlace</button>
      </div>
    </div>
  )
}

function Field({ label, children }) { return <label className="block text-xs font-bold text-slate-500 uppercase mb-1">{label}{children}</label> }
const inputCls = 'w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500'

