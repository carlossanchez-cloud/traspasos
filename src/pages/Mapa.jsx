import { useEffect, useMemo, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { supabase } from '../lib/supabaseClient'
import { Icon } from '../lib/icons'
import { coordsConocidas, titleCase } from '../lib/cityCoords'
import { buscarLugares, rutaEntre, formatoDuracion, formatoKm, ciudadesPorCercania, linkGoogleMaps } from '../lib/rutas'
import { useToast } from '../lib/useToast'
import Toast from '../components/Toast'
import { ButtonSpinner } from '../components/Spinner'

const CENTRO_COLOMBIA = [4.5709, -74.2973]
const CACHE_COORDS = 'mapa-coords-ciudades'

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function cityIcon(stats) {
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;width:85px;">
      <div style="background:#fff;border-radius:12px;box-shadow:0 10px 15px -3px rgb(0 0 0 / .15);border:1px solid #e2e8f0;padding:6px;display:flex;flex-direction:column;align-items:center;width:100%;">
        <div style="font-weight:700;font-size:10px;color:#1e293b;margin-bottom:4px;">${escapeHtml(stats.city)}</div>
        <div style="display:flex;gap:4px;">
          <span style="width:20px;height:20px;border-radius:6px;background:#e6fbf5;color:#00936c;border:1px solid #8cecd0;font-size:10px;display:flex;align-items:center;justify-content:center;font-weight:900;">${stats.Disponible}</span>
          <span style="width:20px;height:20px;border-radius:6px;background:#eff6ff;color:#2563eb;border:1px solid #bfdbfe;font-size:10px;display:flex;align-items:center;justify-content:center;font-weight:900;">${stats.Asignado + stats.EnProceso}</span>
          <span style="width:20px;height:20px;border-radius:6px;background:#fef2f2;color:#dc2626;border:1px solid #fecaca;font-size:10px;display:flex;align-items:center;justify-content:center;font-weight:900;">${stats.Taller}</span>
        </div>
      </div>
    </div>`
  return L.divIcon({ html, className: '', iconSize: [85, 55], iconAnchor: [42, 55], popupAnchor: [0, -55] })
}

// Pin rojo del punto de partida, con el nombre del lugar.
function partidaIcon(nombre) {
  const html = `
    <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-4px)">
      <div style="background:#dc2626;color:#fff;font-weight:800;font-size:11px;padding:3px 8px;border-radius:999px;white-space:nowrap;box-shadow:0 4px 10px rgb(0 0 0 / .25)">${escapeHtml(nombre)}</div>
      <svg width="26" height="34" viewBox="0 0 26 34" style="margin-top:-2px"><path d="M13 33s11-11.5 11-20A11 11 0 0 0 2 13c0 8.5 11 20 11 20z" fill="#dc2626" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13" r="4" fill="#fff"/></svg>
    </div>`
  return L.divIcon({ html, className: '', iconSize: [160, 56], iconAnchor: [80, 56], popupAnchor: [0, -56] })
}

// Mueve el mapa: a un punto, o para que se vea toda la ruta (dejando libre el espacio del panel).
function Encuadre({ punto, linea }) {
  const map = useMap()
  useEffect(() => {
    if (linea?.length) {
      const ancho = map.getContainer().clientWidth
      // En celular el panel se recoge al calcular la ruta: solo queda su encabezado arriba.
      const panel = ancho >= 768 ? [370, 40] : [30, 110]
      map.flyToBounds(L.latLngBounds(linea), { paddingTopLeft: panel, paddingBottomRight: [40, 40], duration: 0.8 })
    } else if (punto) {
      map.flyTo(punto, Math.max(map.getZoom(), 9), { duration: 0.8 })
    }
  }, [punto, linea, map])
  return null
}

const leerCache = () => { try { return JSON.parse(localStorage.getItem(CACHE_COORDS)) || {} } catch { return {} } }

export default function Mapa() {
  const { toast, notify, clear } = useToast()
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [coordsExtra, setCoordsExtra] = useState(leerCache)
  const [panelAbierto, setPanelAbierto] = useState(true)

  const [texto, setTexto] = useState('')
  const [buscando, setBuscando] = useState(false)
  const [opciones, setOpciones] = useState(null) // resultados de la búsqueda cuando hay más de uno
  const [partida, setPartida] = useState(null) // { nombre, region, lat, lon }
  const [principal, setPrincipal] = useState('')
  const [ruta, setRuta] = useState(null) // { km, minutos, recta, linea, aproximada, desde, hasta, ciudad }
  const [calculando, setCalculando] = useState(false)
  const [encuadre, setEncuadre] = useState(null)

  useEffect(() => {
    supabase.from('vehicles').select('placa,modelo,ciudad,estado,cliente').then(({ data, error }) => {
      if (error) notify('Error cargando el mapa: ' + error.message, 'error')
      setVehicles(data || [])
      setLoading(false)
    })
  }, [])

  const cityStats = useMemo(() => {
    const stats = {}
    vehicles.forEach((v) => {
      if (!v.ciudad) return
      const city = titleCase(v.ciudad)
      if (!stats[city]) stats[city] = { city, Disponible: 0, Asignado: 0, Taller: 0, EnProceso: 0, vehiculos: [] }
      // Los que estan en proceso de entrega o de recepcion cuentan con los asignados (estan con el cliente).
      if (v.estado.startsWith('En proceso')) stats[city].EnProceso++
      else if (stats[city][v.estado] !== undefined) stats[city][v.estado]++
      stats[city].vehiculos.push(v)
    })
    return Object.values(stats).map((s) => ({ ...s, coords: coordsConocidas(s.city) || coordsExtra[s.city] || null }))
  }, [vehicles, coordsExtra])

  // Ciudades de la flota que no están en la lista fija: se buscan una vez (de a una, como pide el servicio) y se
  // guardan en el navegador.
  const sinCoords = useMemo(() => cityStats.filter((s) => !s.coords).map((s) => s.city).join('|'), [cityStats])
  useEffect(() => {
    if (!sinCoords) return
    const faltan = sinCoords.split('|')
    let vivo = true
    ;(async () => {
      for (const city of faltan) {
        try {
          const [l] = await buscarLugares(`${city}, Colombia`)
          if (!vivo) return
          if (l) {
            setCoordsExtra((prev) => {
              const nuevo = { ...prev, [city]: [l.lat, l.lon] }
              try { localStorage.setItem(CACHE_COORDS, JSON.stringify(nuevo)) } catch { /* sin espacio: no pasa nada */ }
              return nuevo
            })
          }
        } catch { /* sin conexión al buscador: esa ciudad no sale en el mapa */ }
        await new Promise((r) => setTimeout(r, 1100))
      }
    })()
    return () => { vivo = false }
  }, [sinCoords])

  const ciudades = useMemo(() => ciudadesPorCercania(cityStats.filter((s) => s.coords), partida), [cityStats, partida])

  const elegirPartida = (lugar) => {
    setPartida(lugar); setOpciones(null); setRuta(null)
    setEncuadre({ punto: [lugar.lat, lugar.lon] })
    // Propone la ciudad con sustitutos disponibles más cercana; se puede cambiar.
    const cerca = ciudadesPorCercania(cityStats.filter((s) => s.coords), lugar)
    setPrincipal((cerca.find((c) => c.Disponible > 0) || cerca[0])?.city || '')
  }

  const buscar = async () => {
    if (!texto.trim()) return
    setBuscando(true); setOpciones(null)
    try {
      const lugares = await buscarLugares(texto)
      if (!lugares.length) notify(`No encontré "${texto.trim()}" en Colombia. Revisa cómo está escrito.`, 'error')
      else if (lugares.length === 1) elegirPartida(lugares[0])
      else setOpciones(lugares)
    } catch {
      notify('No se pudo buscar el lugar: revisa tu conexión a internet.', 'error')
    }
    setBuscando(false)
  }

  const usarMiUbicacion = () => {
    if (!('geolocation' in navigator)) { notify('Este navegador no permite usar la ubicación.', 'error'); return }
    setBuscando(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => { elegirPartida({ nombre: 'Mi ubicación', region: '', lat: pos.coords.latitude, lon: pos.coords.longitude }); setBuscando(false) },
      () => { notify('No se pudo obtener tu ubicación.', 'error'); setBuscando(false) },
    )
  }

  const ir = async () => {
    const c = ciudades.find((x) => x.city === principal)
    if (!partida || !c) return
    setCalculando(true)
    const hasta = { lat: c.coords[0], lon: c.coords[1] }
    const r = await rutaEntre(partida, hasta)
    setRuta({ ...r, desde: partida, hasta, ciudad: c })
    setEncuadre({ linea: r.linea })
    setCalculando(false)
    // En celular el panel tapa el mapa: se recoge y el resultado queda en su encabezado.
    if (window.innerWidth < 768) setPanelAbierto(false)
  }

  const limpiar = () => { setPartida(null); setRuta(null); setOpciones(null); setTexto(''); setEncuadre(null) }

  const nombrePartida = partida && (partida.region ? `${partida.nombre}, ${partida.region}` : partida.nombre)
  const disponibles = ruta ? ruta.ciudad.vehiculos.filter((v) => v.estado === 'Disponible') : []

  return (
    <div className="relative h-[calc(100dvh-3.75rem)] lg:h-dvh">
      {loading ? (
        <div className="absolute inset-0 bg-slate-100 animate-pulse" />
      ) : (
        <MapContainer center={CENTRO_COLOMBIA} zoom={6} zoomControl={false} style={{ height: '100%', width: '100%', zIndex: 0 }}>
          <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" subdomains="abc" />
          <Encuadre punto={encuadre?.punto} linea={encuadre?.linea} />
          {ruta && <Polyline positions={ruta.linea} pathOptions={{ color: '#0f766e', weight: 5, opacity: 0.85, dashArray: ruta.aproximada ? '8 10' : null }} />}
          {partida && <Marker position={[partida.lat, partida.lon]} icon={partidaIcon(partida.nombre)} zIndexOffset={1000} />}
          {cityStats.filter((s) => s.coords).map((s) => (
            <Marker key={s.city} position={s.coords} icon={cityIcon(s)}>
              <Popup maxWidth={280} minWidth={240}>
                <div className="p-1">
                  <h4 className="font-bold text-slate-800 border-b border-slate-200 pb-2 mb-2 flex justify-between">
                    {s.city} <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">{s.vehiculos.length} activos</span>
                  </h4>
                  <div className="max-h-[200px] overflow-y-auto text-sm">
                    {s.vehiculos.map((v) => (
                      <div key={v.placa} className="flex justify-between py-1.5 border-b border-slate-50 last:border-0">
                        <span className="font-mono font-bold text-slate-700 text-xs">{v.placa}</span>
                        <span className="text-[11px] text-slate-400">{v.estado === 'Asignado' ? v.cliente : v.estado}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      )}

      <section className="absolute top-3 left-3 right-3 md:right-auto md:w-[340px] z-[400] max-h-[calc(100%-1.5rem)] flex flex-col bg-white/95 backdrop-blur-md shadow-2xl rounded-2xl border border-slate-200 overflow-hidden">
        <button type="button" onClick={() => setPanelAbierto((x) => !x)} aria-expanded={panelAbierto}
          className="shrink-0 bg-slate-800 px-4 py-3 text-white flex items-center gap-2 text-left">
          <Icon name="MapPin" className="w-4 h-4 text-emerald-400" />
          <span className="flex-1">
            <h1 className="text-sm font-black leading-tight">Mapa de la flota</h1>
            <span className="block text-[11px] text-slate-300 font-medium">
              {!panelAbierto && ruta
                ? <><strong className="text-emerald-300">{formatoDuracion(ruta.minutos)} · {formatoKm(ruta.km)}</strong> · {ruta.desde.nombre} ↔ {ruta.ciudad.city}</>
                : '¿A cuánto está el cliente de los sustitutos?'}
            </span>
          </span>
          <Icon name={panelAbierto ? 'ChevronUp' : 'ChevronDown'} className="w-4 h-4 text-slate-300" />
        </button>

        {panelAbierto && (
          <div className="p-4 flex flex-col gap-4 overflow-y-auto">
            <div>
              <label htmlFor="mapa-partida" className="block text-[11px] font-black uppercase tracking-wide text-slate-500 mb-1.5">1. Punto de partida</label>
              {partida ? (
                <div className="flex items-center gap-2 p-2.5 rounded-lg border border-red-200 bg-red-50">
                  <Icon name="MapPin" className="w-4 h-4 text-red-600 shrink-0" />
                  <span className="flex-1 text-sm font-bold text-slate-800">{nombrePartida}</span>
                  <button type="button" onClick={limpiar} className="text-xs font-bold text-slate-500 hover:text-slate-800">Cambiar</button>
                </div>
              ) : (
                <>
                  <div className="flex gap-2">
                    <input id="mapa-partida" value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && buscar()}
                      placeholder="Ciudad o pueblo del cliente" autoComplete="off"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                    <button type="button" onClick={buscar} disabled={buscando || !texto.trim()} aria-label="Buscar lugar"
                      className="shrink-0 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3 rounded-lg grid place-items-center">
                      {buscando ? <ButtonSpinner /> : <Icon name="Search" className="w-4 h-4" />}
                    </button>
                  </div>
                  <button type="button" onClick={usarMiUbicacion} disabled={buscando} className="mt-1.5 text-xs font-bold text-emerald-700 hover:underline disabled:opacity-50">
                    o usar mi ubicación actual
                  </button>
                  {opciones && (
                    <div className="mt-2 rounded-lg border border-slate-200 divide-y divide-slate-100">
                      <p className="px-3 py-1.5 text-[11px] text-slate-500">Hay varios lugares con ese nombre. ¿Cuál es?</p>
                      {opciones.map((l) => (
                        <button key={`${l.nombre}|${l.region}|${l.lat}`} type="button" onClick={() => elegirPartida(l)}
                          className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50">
                          <span className="font-bold text-slate-800">{l.nombre}</span>{l.region && <span className="text-slate-500"> · {l.region}</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div>
              <label htmlFor="mapa-principal" className="block text-[11px] font-black uppercase tracking-wide text-slate-500 mb-1.5">2. Ciudad principal (sustitutos)</label>
              <select id="mapa-principal" value={principal} onChange={(e) => { setPrincipal(e.target.value); setRuta(null) }} disabled={!partida}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm disabled:opacity-60">
                {!partida && <option value="">Primero busca el punto de partida</option>}
                {partida && ciudades.map((c) => (
                  <option key={c.city} value={c.city}>
                    {c.city} · {c.Disponible} disponible{c.Disponible === 1 ? '' : 's'} · {formatoKm(c.recta)}
                  </option>
                ))}
              </select>
              {partida && <p className="mt-1 text-[11px] text-slate-400">De la más cercana a la más lejana, en línea recta.</p>}
            </div>

            <button type="button" onClick={ir} disabled={!partida || !principal || calculando}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-black">
              {calculando ? <><ButtonSpinner /> Calculando ruta...</> : <><Icon name="Navigation" className="w-4 h-4" /> Ir</>}
            </button>

            {ruta && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3" aria-live="polite">
                <p className="text-xs font-bold text-slate-500">{ruta.desde.nombre} ↔ {ruta.ciudad.city}</p>
                <p className="mt-1 flex items-baseline gap-2 flex-wrap">
                  <span className="text-2xl font-black text-slate-900">{formatoDuracion(ruta.minutos)}</span>
                  <span className="text-sm font-bold text-emerald-800">{formatoKm(ruta.km)} por carretera</span>
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {ruta.aproximada
                    ? `Estimado: no se pudo consultar la ruta exacta (${formatoKm(ruta.recta)} en línea recta).`
                    : `Tiempo aproximado sin tráfico · ${formatoKm(ruta.recta)} en línea recta.`}
                </p>
                <p className="text-xs text-slate-700 mt-2">
                  {disponibles.length
                    ? <>Disponibles en {ruta.ciudad.city}: <span className="font-mono font-bold">{disponibles.map((v) => v.placa).join(', ')}</span></>
                    : <>En {ruta.ciudad.city} no hay sustitutos disponibles ahora.</>}
                </p>
                <a href={linkGoogleMaps(ruta.desde, ruta.hasta)} target="_blank" rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
                  Ver en Google Maps (con tráfico) <Icon name="ExternalLink" className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            <div className="flex items-center gap-3 text-[11px] text-slate-500 border-t border-slate-100 pt-3">
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-emerald-100 border border-emerald-300" /> Disponibles</span>
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-blue-100 border border-blue-300" /> Asignados</span>
              <span className="flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-red-100 border border-red-300" /> Taller</span>
            </div>
          </div>
        )}
      </section>
      <Toast {...toast} onClose={clear} />
    </div>
  )
}
