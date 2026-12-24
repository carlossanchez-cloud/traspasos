import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle, CircleNotch, DownloadSimple, FileArrowUp, FileCsv, ImageSquare, Plus, Sparkle, WarningCircle, X,
} from '@phosphor-icons/react'
import Marco from '../../components/Marco'
import { Campo, Encabezado } from '../../components/ui'
import { useNombre } from '../../lib/useNombre'
import { useAuth } from '../../lib/AuthProvider'
import { CLAVE_BORRADOR_CORRECTIVOS as CLAVE_BORRADOR, tipoRecobro } from '../../lib/recobros'
import {
  ACTIVIDADES, CODIGO_FORMATO, COP, DIFICULTADES, SISTEMAS, TIPOS_MANTENIMIENTO, VALOR_HORA_GESTOR,
  adicDesdeDcto, csvInforme, hoyLocal, leerCotizacionSinIA, lineasIncluidas, modeloInforme, netoLinea, nombreArchivo,
  nuevaLinea, parseNum, quitarIvaIncluido, totalesDe,
} from '../../lib/recobroCorrectivo'
import { MENSAJE_ERROR_IA, leerCotizacionConIA, redactarConceptoConIA, textoDePdf, tieneTexto } from '../../lib/recobroIA'
import { MARCO_RECOBRO, NavRecobro, OtrosRecobros } from './Tipo'
import { guardarEnHistorial } from './historialDatos'

// Recobro por mantenimientos correctivos no incluidos (formato GTS-FOR-003): se carga la cotización del taller, la
// IA (o, sin ella, un lector de texto) llena la tabla, el gestor escoge qué recobrar y descarga el PDF o el CSV.
// El borrador se guarda en este navegador; las fotos no (pesan demasiado). Al descargar el PDF, el informe queda
// en el historial (paso SQL 32); cada informe tiene un informeId y, si se corrige y se descarga otra vez, se guarda
// como una versión nueva del mismo informe.

// Identificador del informe (uuid). crypto.randomUUID solo existe en https/localhost: si falta, se arma a mano.
function nuevoInformeId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID()
  const b = globalThis.crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

function estadoInicial(nombre = '', correo = '') {
  return {
    fDilig: hoyLocal(), fOcurr: '', fEntrada: '', placa: '', proveedor: '', cliente: '', tipo: 'CORRECTIVO',
    kmAplica: true, km: '', revision: '', novedad: '', sintoma: '', concepto: '',
    gNombre: nombre, gCargo: 'Administrador de flota', gTel: '', gCorreo: correo,
    lineas: [nuevaLinea(), nuevaLinea()],
    informeId: nuevoInformeId(),
  }
}

function cargarBorrador(nombre, correo) {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_BORRADOR) || 'null')
    if (guardado && Array.isArray(guardado.lineas)) {
      return {
        ...estadoInicial(nombre, correo), ...guardado, fDilig: hoyLocal(), gNombre: guardado.gNombre || nombre, gCorreo: guardado.gCorreo || correo,
        informeId: guardado.informeId || nuevoInformeId(),
      }
    }
  } catch { /* borrador dañado: se empieza de cero */ }
  return estadoInicial(nombre, correo)
}

function guardarBorrador(estado) {
  try { localStorage.setItem(CLAVE_BORRADOR, JSON.stringify(estado)) } catch { /* sin espacio: no se guarda */ }
}

const AVISO_IVA = ' La cotización traía los precios con IVA incluido: se lo quité.'
const lineaVacia = (l) => !l.descripcion.trim() && !parseNum(l.precio)

export default function RecobroCorrectivos({ ruta }) {
  const tipo = tipoRecobro(ruta)
  const enlaceHistorial = { to: `${ruta}/historial`, texto: 'Ver historial' }
  const { nombre, correo } = useNombre()
  const { puedeEditar } = useAuth()
  // Lo último que se guardó en el historial desde esta pantalla: si se descarga otra vez sin cambios, no se repite.
  const ultimoGuardado = useRef(null)
  const [e, setE] = useState(() => cargarBorrador(nombre, correo))
  const [fotos, setFotos] = useState([])
  const [msgCot, setMsgCot] = useState(null)
  const [msgConcepto, setMsgConcepto] = useState(null)
  const [msgExp, setMsgExp] = useState(null)
  const [ocupado, setOcupado] = useState('')
  const [armado, setArmado] = useState(false)
  const temporizador = useRef(null)

  // El borrador se guarda 400 ms después del último cambio y, por si acaso, al salir de la página.
  const ultimoEstado = useRef(e)
  useEffect(() => {
    ultimoEstado.current = e
    const t = setTimeout(() => guardarBorrador(e), 400)
    return () => clearTimeout(t)
  }, [e])
  useEffect(() => () => { clearTimeout(temporizador.current); guardarBorrador(ultimoEstado.current) }, [])

  const set = (campo, valor) => setE((x) => ({ ...x, [campo]: valor }))
  const setLinea = (id, cambios) => setE((x) => ({
    ...x,
    lineas: x.lineas.map((l) => {
      if (l.id !== id) return l
      const nueva = { ...l, ...cambios }
      if ('dcto' in cambios) {
        const adic = adicDesdeDcto(cambios.dcto)
        if (adic !== null) Object.assign(nueva, { adic, adicAuto: true })
      }
      if ('adic' in cambios) nueva.adicAuto = false
      return nueva
    }),
  }))
  const agregarLinea = () => setE((x) => ({ ...x, lineas: [...x.lineas, nuevaLinea()] }))
  const quitarLinea = (id) => setE((x) => ({ ...x, lineas: x.lineas.filter((l) => l.id !== id) }))
  const limpiarTabla = () => setE((x) => ({ ...x, lineas: [nuevaLinea()] }))

  // Pone en la tabla lo que se leyó de la cotización (con o sin IA).
  const aplicarLectura = ({ cabecera = {}, lineas = [] }) => setE((x) => {
    const todas = [
      ...x.lineas.filter((l) => !lineaVacia(l)),
      ...lineas.map((l) => nuevaLinea(l)),
    ]
    return {
      ...x,
      placa: x.placa || String(cabecera.placa || '').toUpperCase(),
      proveedor: x.proveedor || String(cabecera.proveedor || ''),
      km: x.km || String(cabecera.kilometraje || ''),
      lineas: todas.length ? todas : [nuevaLinea()],
    }
  })

  async function leerCotizacion(archivo) {
    if (!archivo) return
    if (archivo.type !== 'application/pdf' && !/\.pdf$/i.test(archivo.name)) { setMsgCot({ tipo: 'error', texto: 'Suelta un archivo PDF.' }); return }
    setOcupado('cotizacion')
    setMsgCot({ tipo: 'cargando', texto: 'Leyendo el PDF…' })
    try {
      let texto = ''
      try { texto = await textoDePdf(archivo) } catch { setMsgCot({ tipo: 'error', texto: 'No se pudo abrir el PDF. Revisa que no esté dañado o protegido con clave.' }); return }
      setMsgCot({ tipo: 'cargando', texto: 'La IA está leyendo la cotización…' })
      const r = await leerCotizacionConIA(archivo, texto)
      if (r.datos) {
        const cab = r.datos.cabecera || {}
        const { lineas, ivaIncluido } = quitarIvaIncluido((r.datos.lineas || []).map((l) => ({ ...l, precio: l.precioUnitario ?? l.precio })),
          Number(cab.subtotalSinIva) || 0, Number(cab.totalConIva) || 0)
        const n = lineas.length
        aplicarLectura({ cabecera: cab, lineas })
        setMsgCot(n ? { tipo: 'ok', texto: `${n} ${n === 1 ? 'línea cargada' : 'líneas cargadas'} con IA, con precios sin IVA.${ivaIncluido ? AVISO_IVA : ''} Marca cuáles recobras y revisa los precios.` }
          : { tipo: 'error', texto: 'La IA no encontró líneas en el PDF. Agrégalas con «Agregar línea».' })
        return
      }
      const porque = MENSAJE_ERROR_IA[r.error] || MENSAJE_ERROR_IA.no_disponible
      if (!tieneTexto(texto)) { setMsgCot({ tipo: 'error', texto: `${porque} El PDF es una imagen escaneada y sin IA no se puede leer: agrega las líneas a mano.` }); return }
      const sinIA = leerCotizacionSinIA(texto)
      aplicarLectura(sinIA)
      const n = sinIA.lineas.length
      setMsgCot(n ? { tipo: 'aviso', texto: `${porque} Leí el PDF sin IA: ${n} ${n === 1 ? 'línea' : 'líneas'}, con precios sin IVA.${sinIA.ivaIncluido ? AVISO_IVA : ''} Revisa descripción, sistema, cantidad y precio de cada una.` }
        : { tipo: 'error', texto: `${porque} Sin IA no encontré líneas en el PDF: agrégalas con «Agregar línea».` })
    } finally {
      setOcupado('')
    }
  }

  async function generarConcepto() {
    const lineas = lineasIncluidas(e.lineas)
    if (!lineas.length) { setMsgConcepto({ tipo: 'error', texto: 'Marca al menos una línea a incluir en la tabla de actividades.' }); return }
    setOcupado('concepto')
    setMsgConcepto({ tipo: 'cargando', texto: 'La IA está redactando…' })
    const r = await redactarConceptoConIA({
      placa: e.placa, km: e.kmAplica ? e.km : '', sintoma: e.sintoma, novedad: e.novedad,
      lineas: lineas.map(({ sistema, actividad, insumo }) => ({ sistema, actividad, insumo })),
    })
    setOcupado('')
    if (!r.datos) { setMsgConcepto({ tipo: 'error', texto: `${MENSAJE_ERROR_IA[r.error] || MENSAJE_ERROR_IA.no_disponible} Escribe el concepto a mano.` }); return }
    setE((x) => ({ ...x, novedad: x.novedad || String(r.datos.novedad || ''), concepto: String(r.datos.concepto || '') }))
    setMsgConcepto({ tipo: 'ok', texto: 'Concepto generado. Revísalo y ajústalo si hace falta.' })
  }

  function agregarFotos(archivos) {
    archivos.filter((f) => f.type.startsWith('image/')).forEach((f) => {
      const r = new FileReader()
      r.onload = () => setFotos((x) => [...x, { id: `${Date.now()}-${Math.random()}`, url: String(r.result), nombre: f.name }])
      r.readAsDataURL(f)
    })
  }

  async function descargarPdf() {
    const m = modeloInforme(e)
    if (!m.lineas.length) { setMsgExp({ tipo: 'error', texto: 'Marca al menos una línea a incluir en el informe.' }); return }
    setOcupado('pdf')
    setMsgExp({ tipo: 'cargando', texto: 'Generando el PDF…' })
    try {
      const { crearPdfRecobro } = await import('../../lib/recobroPdf')
      const doc = await crearPdfRecobro(m, fotos.map((f) => f.url))
      const archivo = nombreArchivo(m, 'pdf')
      doc.save(archivo)
      // Guardar en el historial: los datos del formulario y el mismo PDF que se descargó.
      const firma = JSON.stringify({ ...e, fDilig: '' }) + fotos.map((f) => f.id).join()
      if (!puedeEditar) { setMsgExp({ tipo: 'aviso', texto: `Descargado: ${archivo}. Tu usuario es de solo lectura, así que no se guarda en el historial.` }); return }
      if (ultimoGuardado.current?.firma === firma) {
        const u = ultimoGuardado.current
        setMsgExp({ tipo: 'ok', texto: `Descargado otra vez. Ya estaba guardado en el historial como el informe N.º ${u.numero}${u.version > 1 ? `, versión ${u.version}` : ''}.`, enlace: enlaceHistorial })
        return
      }
      setMsgExp({ tipo: 'cargando', texto: `Descargado: ${archivo}. Guardando en el historial…` })
      const r = await guardarEnHistorial({
        tipo: tipo.id, informeId: e.informeId, placa: e.placa, cliente: e.cliente, proveedor: e.proveedor, valorTotal: m.total,
        datos: e, pdf: doc.output('blob'), autor: { nombre, correo },
      })
      if (r.numero) {
        ultimoGuardado.current = { firma, ...r }
        setMsgExp({ tipo: 'ok', texto: `Descargado y guardado en el historial como el informe N.º ${r.numero}${r.version > 1 ? `, versión ${r.version}` : ''}.`, enlace: enlaceHistorial })
      } else if (r.faltaSql) {
        setMsgExp({ tipo: 'aviso', texto: `Descargado: ${archivo}. Todavía no queda guardado en el historial: falta que Carlos prepare la base de datos (paso 32).` })
      } else {
        setMsgExp({ tipo: 'error', texto: `Descargado: ${archivo}, pero no se pudo guardar en el historial (${r.error}). Descárgalo otra vez para reintentar.` })
      }
    } catch (err) {
      setMsgExp({ tipo: 'error', texto: `No se pudo generar el PDF${err?.message ? `: ${err.message}` : ''}.` })
    } finally {
      setOcupado('')
    }
  }

  function descargarCsv() {
    const m = modeloInforme(e)
    if (!m.lineas.length) { setMsgExp({ tipo: 'error', texto: 'Marca al menos una línea a incluir.' }); return }
    const url = URL.createObjectURL(new Blob([csvInforme(m)], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = nombreArchivo(m, 'csv')
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMsgExp({ tipo: 'ok', texto: `Descargado: ${nombreArchivo(m, 'csv')}` })
  }

  function nuevoInforme() {
    if (!armado) {
      setArmado(true)
      temporizador.current = setTimeout(() => setArmado(false), 4000)
      return
    }
    clearTimeout(temporizador.current)
    setArmado(false)
    setE(estadoInicial(nombre, correo))
    ultimoGuardado.current = null
    setFotos([])
    setMsgCot(null); setMsgConcepto(null); setMsgExp(null)
    try { localStorage.removeItem(CLAVE_BORRADOR) } catch { /* nada */ }
    window.scrollTo({ top: 0 })
  }

  const incluidas = e.lineas.filter((l) => l.incluir).length
  const t = totalesDe(e.lineas)

  return (
    <Marco className={MARCO_RECOBRO}>
      {/* Más ancha que las demás páginas: en pantallas grandes la tabla de 15 columnas cabe sin desplazarse. */}
      <div className="w-full max-w-[88rem] mx-auto flex-1 flex flex-col">
        <NavRecobro t={tipo} />
        <Encabezado icono="correctivos" titulo="Recobro por mantenimientos correctivos no incluidos"
          descripcion="Carga la cotización del taller, escoge qué se le cobra al cliente y descarga el informe membreteado.">
          <span className="hidden sm:inline text-xs font-semibold text-slate-500 tabular-nums">{CODIGO_FORMATO}</span>
          <button type="button" onClick={nuevoInforme} className={armado ? 'btn-peligro btn-sm' : 'btn-secundario btn-sm'}>
            {armado ? '¿Borrar este informe? Clic otra vez' : 'Empezar otro informe'}
          </button>
        </Encabezado>

        <div className="space-y-5">
          <Bloque n={1} titulo="Cotización y fotos" ayuda="La IA lee la cotización del taller y llena la tabla de actividades.">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <ZonaArchivo icono={FileArrowUp} titulo="Cotización del proveedor (PDF)" texto="Arrástrala aquí o haz clic para buscarla."
                  accept="application/pdf" ocupado={ocupado === 'cotizacion'} onArchivos={(fs) => leerCotizacion(fs[0])} destacada />
                <Mensaje m={msgCot} />
              </div>
              <div>
                <ZonaArchivo icono={ImageSquare} titulo="Fotos de soporte" texto="Arrastra o haz clic para seleccionar imágenes."
                  accept="image/*" multiple onArchivos={agregarFotos} />
                {fotos.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2" aria-label="Fotos de soporte">
                    {fotos.map((f) => (
                      <li key={f.id} className="relative">
                        <img src={f.url} alt={f.nombre} className="w-20 h-20 rounded-lg object-cover border border-slate-200" />
                        <button type="button" aria-label={`Quitar ${f.nombre}`} onClick={() => setFotos((x) => x.filter((y) => y.id !== f.id))}
                          className="absolute -top-2 -right-2 grid place-items-center w-6 h-6 rounded-full bg-white border border-slate-300 text-slate-600 shadow-sm hover:text-red-600 hover:border-red-300">
                          <X weight="bold" className="w-3 h-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </Bloque>

          <Bloque n={2} titulo="Datos de la orden">
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
              <Campo etiqueta="Fecha de diligenciamiento"><input className="campo" type="date" value={e.fDilig} disabled /></Campo>
              <Campo etiqueta="Fecha de ocurrencia">
                <input className="campo" type="date" value={e.fOcurr}
                  onChange={(ev) => setE((x) => ({ ...x, fOcurr: ev.target.value, fEntrada: x.fEntrada || ev.target.value }))} />
              </Campo>
              <Campo etiqueta="Entrada al taller"><input className="campo" type="date" value={e.fEntrada} onChange={(ev) => set('fEntrada', ev.target.value)} /></Campo>
              <Campo etiqueta="Placa"><input className="campo uppercase" value={e.placa} placeholder="ABC123" onChange={(ev) => set('placa', ev.target.value.toUpperCase())} /></Campo>
              <Campo etiqueta="Proveedor"><input className="campo" value={e.proveedor} placeholder="Taller o proveedor" onChange={(ev) => set('proveedor', ev.target.value)} /></Campo>
              <Campo etiqueta="Cliente (final)"><input className="campo" value={e.cliente} placeholder="Razón social del cliente" onChange={(ev) => set('cliente', ev.target.value)} /></Campo>
              <Campo etiqueta="Tipo de mantenimiento">
                <select className="campo" value={e.tipo} onChange={(ev) => set('tipo', ev.target.value)}>
                  {TIPOS_MANTENIMIENTO.map((x) => <option key={x}>{x}</option>)}
                </select>
              </Campo>
              <div>
                <span className="etiqueta" id="etq-km">Kilometraje</span>
                <div className="flex items-center gap-2.5">
                  <input type="checkbox" checked={e.kmAplica} onChange={(ev) => set('kmAplica', ev.target.checked)}
                    aria-label="Incluir el kilometraje en el informe" className="w-5 h-5 shrink-0 accent-petroleo-700" />
                  <input className="campo" value={e.km} placeholder="106.814 km" disabled={!e.kmAplica} aria-labelledby="etq-km" onChange={(ev) => set('km', ev.target.value)} />
                </div>
              </div>
              <Campo etiqueta="Revisión"><input className="campo" value={e.revision} placeholder="Opcional" onChange={(ev) => set('revision', ev.target.value)} /></Campo>
            </div>
          </Bloque>

          <Bloque n={3} titulo="Novedad y concepto" ayuda="La IA redacta el concepto técnico con las líneas que marques en la tabla.">
            <div className="grid gap-4">
              <Campo etiqueta="Descripción de la novedad (lo que reporta el cliente)">
                <input className="campo" value={e.novedad} placeholder="Ej.: Se ingresa vehículo por testigos." onChange={(ev) => set('novedad', ev.target.value)} />
              </Campo>
              <Campo etiqueta="Síntoma o hallazgo corto para la IA">
                <input className="campo" value={e.sintoma} placeholder="Ej.: corto en luz de freno; testigo eléctrico encendido" onChange={(ev) => set('sintoma', ev.target.value)} />
              </Campo>
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="btn-secundario" onClick={generarConcepto} disabled={ocupado === 'concepto'}>
                  {ocupado === 'concepto' ? <CircleNotch className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Sparkle weight="fill" className="w-4 h-4 text-menta-700" aria-hidden="true" />}
                  Generar concepto con IA
                </button>
                <Mensaje m={msgConcepto} enLinea />
              </div>
              <Campo etiqueta="Concepto preliminar y acciones a tomar">
                <textarea className="campo" rows={5} value={e.concepto} onChange={(ev) => set('concepto', ev.target.value)}
                  placeholder="La IA redacta aquí el concepto técnico a partir de las líneas incluidas y el síntoma. Puedes editarlo." />
              </Campo>
            </div>
          </Bloque>

          <Bloque n={4} titulo="Actividades de la orden" ayuda="Marca en «Incluir» lo que se le recobra al cliente."
            accion={<span className="text-[13px] font-semibold text-slate-600 tabular-nums">{incluidas} de {e.lineas.length} incluidas</span>}>
            <TablaActividades lineas={e.lineas} setLinea={setLinea} quitarLinea={quitarLinea} />
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn-secundario btn-sm" onClick={agregarLinea}><Plus weight="bold" className="w-4 h-4" aria-hidden="true" /> Agregar línea</button>
              <button type="button" className="btn-secundario btn-sm" onClick={limpiarTabla}>Limpiar tabla</button>
            </div>
            <dl className="mt-5 grid gap-x-6 gap-y-2 rounded-xl bg-slate-50 border border-slate-200 p-4 text-[13px] text-slate-600 sm:grid-cols-2">
              <Regla t="Precio sin IVA">Valor de una unidad antes de IVA. El IVA (19 %) se suma una sola vez, al final, en los totales.</Regla>
              <Regla t="Cant.">Unidades del ítem. Si la lectura confundió una columna (por ejemplo el 19 del IVA), corrígela aquí.</Regla>
              <Regla t="% Dcto">Responsabilidad de rentandes: 0 % = se le recobra todo al cliente; un % alto lo absorbe rentandes.</Regla>
              <Regla t="% Adic. base">Margen que no ve el cliente. Con descuento se sugiere solo en (descuento − 5); sin descuento lo decides tú.</Regla>
              <Regla t="% Prorr.">Parte del valor que se cobra (100 % = todo).</Regla>
              <Regla t="Serv. adic.">La línea se cobra como (precio + horas del gestor × {COP(VALOR_HORA_GESTOR)}) × (1 + dificultad), sin descuento, adicional ni prorrateo.</Regla>
            </dl>
          </Bloque>

          <Bloque n={5} titulo="Firma del gestor" ayuda="Así firma el informe que recibe el cliente.">
            <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <Campo etiqueta="Nombre del gestor"><input className="campo" value={e.gNombre} placeholder="Nombre y apellido" onChange={(ev) => set('gNombre', ev.target.value)} /></Campo>
              <Campo etiqueta="Cargo"><input className="campo" value={e.gCargo} onChange={(ev) => set('gCargo', ev.target.value)} /></Campo>
              <Campo etiqueta="Teléfono o celular"><input className="campo" type="tel" value={e.gTel} placeholder="+57 …" onChange={(ev) => set('gTel', ev.target.value)} /></Campo>
              <Campo etiqueta="Correo electrónico"><input className="campo" type="email" value={e.gCorreo} placeholder="nombre@rentandes.com" onChange={(ev) => set('gCorreo', ev.target.value)} /></Campo>
            </div>
          </Bloque>

          <Bloque n={6} titulo="Totales y descarga">
            <div className="grid gap-6 md:grid-cols-[1fr_22rem] md:items-end">
              <div className="text-[13px] text-slate-500 space-y-1 order-2 md:order-1">
                <p>Al descargar el PDF, el informe queda guardado en el historial con su PDF. Si lo corriges y lo descargas otra vez, se guarda como una versión nueva.</p>
                <p>Mientras trabajas, el borrador se guarda en este navegador hasta que hagas «Empezar otro informe». Las fotos no: si recargas la página, vuelve a subirlas.</p>
                <p>El PDF muestra al cliente el precio y el descuento finales; el % adicional no aparece.</p>
              </div>
              <div className="order-1 md:order-2">
                <dl className="space-y-2" aria-label="Totales del recobro">
                  <Total k="Mantenimiento ($ COP)" v={t.mant} fuerte />
                  <Total k="Administración (10 %)" v={t.admin} fuerte />
                  <div className="border-t border-dashed border-slate-200 my-2" />
                  <Total k="Valor antes de IVA" v={t.antes} />
                  <Total k="IVA orden (19 %)" v={t.iva} />
                  <div className="border-t border-dashed border-slate-200 my-2" />
                  <Total k="Valor total" v={t.total} fuerte grande />
                </dl>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <Mensaje m={msgExp} enLinea />
              <button type="button" className="btn-secundario" onClick={descargarCsv}><FileCsv className="w-4 h-4" aria-hidden="true" /> Descargar datos (CSV)</button>
              <button type="button" className="btn-primario" onClick={descargarPdf} disabled={ocupado === 'pdf'}>
                {ocupado === 'pdf' ? <CircleNotch className="w-4 h-4 animate-spin" aria-hidden="true" /> : <DownloadSimple weight="bold" className="w-4 h-4" aria-hidden="true" />}
                Descargar PDF membreteado
              </button>
            </div>
          </Bloque>
        </div>

        <OtrosRecobros actual={ruta} />
      </div>
    </Marco>
  )
}

function Bloque({ n, titulo, ayuda, accion, children }) {
  const id = useId()
  return (
    <section className="panel" aria-labelledby={id}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 px-5 py-4 sm:px-6 border-b border-slate-100">
        <span aria-hidden="true" className="grid place-items-center w-7 h-7 shrink-0 rounded-full bg-petroleo-800 text-menta-400 text-[13px] font-extrabold tabular-nums">{n}</span>
        <div className="flex-1 min-w-0">
          <h2 id={id} className="text-[15px] font-bold text-petroleo-800">{titulo}</h2>
          {ayuda && <p className="text-[13px] text-slate-500 text-pretty">{ayuda}</p>}
        </div>
        {accion}
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  )
}

function ZonaArchivo({ icono: IconoZona, titulo, texto, accept, multiple, onArchivos, ocupado, destacada }) {
  const input = useRef(null)
  const [encima, setEncima] = useState(false)
  const soltar = (ev) => { ev.preventDefault(); setEncima(false); onArchivos([...ev.dataTransfer.files]) }
  return (
    <div role="button" tabIndex={0} aria-label={titulo} aria-busy={ocupado || undefined}
      onClick={() => input.current?.click()}
      onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); input.current?.click() } }}
      onDragOver={(ev) => { ev.preventDefault(); setEncima(true) }} onDragEnter={(ev) => { ev.preventDefault(); setEncima(true) }}
      onDragLeave={() => setEncima(false)} onDrop={soltar}
      className={`flex items-center gap-4 rounded-xl border-2 border-dashed px-5 py-5 cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petroleo-700 ${encima
        ? 'border-menta-500 bg-menta-50' : destacada ? 'border-menta-400/80 bg-menta-50/50 hover:bg-menta-50' : 'border-slate-300 bg-slate-50/60 hover:border-menta-400/80 hover:bg-menta-50/40'}`}>
      <span className="grid place-items-center w-11 h-11 shrink-0 rounded-xl bg-white text-petroleo-700 border border-petroleo-100 shadow-sm">
        {ocupado ? <CircleNotch className="w-5 h-5 animate-spin" aria-hidden="true" /> : <IconoZona className="w-5 h-5" aria-hidden="true" />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-bold text-petroleo-800">{titulo}</span>
        <span className="block text-[13px] text-slate-500">{texto}</span>
      </span>
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden
        onChange={(ev) => { onArchivos([...ev.target.files]); ev.target.value = '' }} />
    </div>
  )
}

const ESTILO_MENSAJE = {
  cargando: ['text-slate-600', CircleNotch, 'animate-spin'],
  ok: ['text-menta-700', CheckCircle, ''],
  aviso: ['text-amber-800', WarningCircle, ''],
  error: ['text-red-700', WarningCircle, ''],
}

function Mensaje({ m, enLinea }) {
  if (!m) return enLinea ? null : <p role="status" aria-live="polite" className="sr-only" />
  const [color, IconoMsg, extra] = ESTILO_MENSAJE[m.tipo] || ESTILO_MENSAJE.ok
  return (
    <p role="status" aria-live="polite" className={`flex items-start gap-1.5 text-[13px] font-medium ${color} ${enLinea ? '' : 'mt-2.5'}`}>
      <IconoMsg weight="bold" className={`w-4 h-4 mt-px shrink-0 ${extra}`} aria-hidden="true" />
      <span className="text-pretty">
        {m.texto}
        {m.enlace && <> <Link to={m.enlace.to} className="font-bold underline underline-offset-2 hover:text-petroleo-800">{m.enlace.texto}</Link></>}
      </span>
    </p>
  )
}

function Regla({ t, children }) {
  return (
    <div>
      <dt className="inline font-bold text-petroleo-800">{t}: </dt>
      <dd className="inline">{children}</dd>
    </div>
  )
}

function Total({ k, v, fuerte, grande }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className={fuerte ? `font-bold text-petroleo-800 ${grande ? 'text-lg' : 'text-[15px]'}` : 'text-sm text-slate-500'}>{k}</dt>
      <dd className={`tabular-nums ${fuerte ? `font-extrabold text-menta-700 ${grande ? 'text-xl' : 'text-[15px]'}` : 'text-sm font-semibold text-slate-800'}`}>{COP(v)}</dd>
    </div>
  )
}

// Anchos fijos (px) para que cada celda quepa; la descripción toma el resto. En pantallas angostas la tabla se
// desplaza de lado con «Incluir» fijo a la izquierda (y, desde tableta, el valor neto fijo a la derecha).
const COLUMNAS = [
  ['Incluir', 56, 'text-center'], ['Sistema', 144], ['Actividad', 136], ['Insumo / descripción', null], ['Und', 52],
  ['Cant.', 56], ['Precio sin IVA', 96], ['% Dcto', 56], ['% Adic. base', 64], ['% Prorr.', 60], ['Serv. adic.', 56, 'text-center'],
  ['Horas gestor', 60], ['Dificultad', 120], ['Vlr. neto', 104, 'text-right'], ['', 44],
]
const FONDO_INCLUIDA = 'bg-[#f2fbf7]'

function TablaActividades({ lineas, setLinea, quitarLinea }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200">
      <table className="table-fixed w-full min-w-[1300px] text-sm">
        <colgroup>{COLUMNAS.map(([t, ancho]) => <col key={t || 'quitar'} style={ancho ? { width: ancho } : undefined} />)}</colgroup>
        <thead className="bg-slate-50">
          <tr>
            {COLUMNAS.map(([t, , alin = 'text-left'], i) => (
              <th key={t || 'quitar'} scope="col" className={`px-1.5 py-2.5 text-[11px] font-bold uppercase tracking-[0.05em] text-slate-500 leading-tight bg-slate-50 ${alin} ${
                i === 0 ? 'sticky left-0 z-10' : i === COLUMNAS.length - 2 ? 'sm:sticky right-11 z-10 sm:shadow-[-10px_0_10px_-10px_rgb(0_54_51/0.25)]' : i === COLUMNAS.length - 1 ? 'sm:sticky right-0 z-10' : ''}`}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lineas.map((l, i) => {
            const apagado = l.incluir ? '' : 'opacity-50'
            const fondo = l.incluir ? FONDO_INCLUIDA : 'bg-white'
            const n = i + 1
            const num = (campo, etiqueta, extra = {}) => (
              <input className={`celda text-right ${extra.className || ''}`} inputMode="decimal" value={l[campo]} aria-label={`${etiqueta}, línea ${n}`}
                disabled={extra.disabled} onChange={(ev) => setLinea(l.id, { [campo]: ev.target.value })} />
            )
            return (
              <tr key={l.id} className={`border-t border-slate-100 ${fondo}`}>
                <td className={`sticky left-0 z-10 px-2 py-2 text-center ${fondo}`}>
                  <input type="checkbox" checked={l.incluir} aria-label={`Incluir línea ${n}`} className="w-5 h-5 accent-petroleo-700 align-middle"
                    onChange={(ev) => setLinea(l.id, { incluir: ev.target.checked })} />
                </td>
                <td className={`px-1 py-2 ${apagado}`}>
                  <select className="celda" value={l.sistema} aria-label={`Sistema, línea ${n}`} onChange={(ev) => setLinea(l.id, { sistema: ev.target.value })}>
                    {SISTEMAS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </td>
                <td className={`px-1 py-2 ${apagado}`}>
                  <select className="celda" value={l.actividad} aria-label={`Actividad, línea ${n}`} onChange={(ev) => setLinea(l.id, { actividad: ev.target.value })}>
                    {ACTIVIDADES.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </td>
                <td className={`px-1 py-2 ${apagado}`}>
                  <input className="celda" value={l.descripcion} aria-label={`Insumo o descripción, línea ${n}`} onChange={(ev) => setLinea(l.id, { descripcion: ev.target.value })} />
                </td>
                <td className={`px-1 py-2 ${apagado}`}>
                  <input className="celda" value={l.unidad} aria-label={`Unidad, línea ${n}`} onChange={(ev) => setLinea(l.id, { unidad: ev.target.value })} />
                </td>
                <td className={`px-1 py-2 ${apagado}`}>{num('cantidad', 'Cantidad')}</td>
                <td className={`px-1 py-2 ${apagado}`}>{num('precio', 'Precio unitario sin IVA')}</td>
                <td className={`px-1 py-2 ${apagado}`}>{num('dcto', '% descuento', { disabled: l.servAdic })}</td>
                <td className={`px-1 py-2 ${apagado}`}>
                  {num('adic', '% adicional base', { disabled: l.servAdic, className: l.adicAuto && !l.servAdic ? 'bg-menta-50 border-menta-200 text-menta-700' : '' })}
                </td>
                <td className={`px-1 py-2 ${apagado}`}>{num('prorr', '% prorrateo', { disabled: l.servAdic })}</td>
                <td className={`px-2 py-2 text-center ${apagado}`}>
                  <input type="checkbox" checked={l.servAdic} aria-label={`Servicio adicional, línea ${n}`} className="w-5 h-5 accent-petroleo-700 align-middle"
                    onChange={(ev) => setLinea(l.id, { servAdic: ev.target.checked })} />
                </td>
                <td className={`px-1 py-2 ${apagado}`}>{num('horas', 'Horas del gestor', { disabled: !l.servAdic })}</td>
                <td className={`px-1 py-2 ${apagado}`}>
                  <select className="celda" value={l.dificultad} disabled={!l.servAdic} aria-label={`Dificultad, línea ${n}`}
                    onChange={(ev) => setLinea(l.id, { dificultad: Number(ev.target.value) })}>
                    {DIFICULTADES.map((d) => <option key={d.valor} value={d.valor}>{d.etiqueta}</option>)}
                  </select>
                </td>
                <td className={`sm:sticky right-11 z-10 px-2 py-2 text-right font-bold tabular-nums whitespace-nowrap sm:shadow-[-10px_0_10px_-10px_rgb(0_54_51/0.25)] ${fondo} ${l.incluir ? 'text-petroleo-800' : 'text-slate-400'}`}>{COP(netoLinea(l))}</td>
                <td className={`sm:sticky right-0 z-10 px-1.5 py-2 ${fondo}`}>
                  <button type="button" aria-label={`Quitar línea ${n}`} onClick={() => quitarLinea(l.id)}
                    className="grid place-items-center w-8 h-8 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors">
                    <X weight="bold" className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            )
          })}
          {!lineas.length && (
            <tr><td colSpan={COLUMNAS.length} className="px-4 py-8 text-center text-sm text-slate-500">No hay líneas. Carga la cotización o usa «Agregar línea».</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}
