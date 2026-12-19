'use client'
import dynamic from 'next/dynamic'
import { useMemo, useState } from 'react'
import { Crosshair, LocateFixed, MapPin, Search } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Entrada } from '@/components/ui/campo'
import { Tarjeta } from '@/components/ui/tarjeta'
import { Encabezado } from '@/components/ui/varios'
import { CITY_COORDS, cityCoords, distanceKm, titleCase } from '@/lib/dominio/cityCoords'
import { estadoUI } from '@/lib/estados'

// Leaflet usa window: el mapa se carga solo en el navegador.
const Lienzo = dynamic(() => import('./lienzo'), { ssr: false, loading: () => <div className="h-full rounded-tarjeta bg-petroleo-50 animate-pulse" /> })

export type VMapa = { placa: string; modelo: string; ciudad: string; estado: string; cliente: string | null; tipo_vehiculo: string }
export type CiudadMapa = { ciudad: string; coords: [number, number]; vehiculos: VMapa[]; disponibles: number; conCliente: number; taller: number }

export function MapaVista({ vehiculos }: { vehiculos: VMapa[] }) {
  const [centro, setCentro] = useState<[number, number] | null>(null)
  const [texto, setTexto] = useState('')
  const [cercanos, setCercanos] = useState<(VMapa & { dist: number })[]>([])
  const [ubicando, setUbicando] = useState(false)

  const ciudades = useMemo<CiudadMapa[]>(() => {
    const m: Record<string, CiudadMapa> = {}
    for (const v of vehiculos) {
      const c = titleCase(v.ciudad)
      m[c] ??= { ciudad: c, coords: cityCoords(c) as [number, number], vehiculos: [], disponibles: 0, conCliente: 0, taller: 0 }
      m[c].vehiculos.push(v)
      if (v.estado === 'Disponible') m[c].disponibles++
      else if (v.estado === 'Taller') m[c].taller++
      else m[c].conCliente++
    }
    return Object.values(m).sort((a, b) => b.vehiculos.length - a.vehiculos.length)
  }, [vehiculos])

  const buscar = (lat: number, lon: number) => {
    setCercanos(vehiculos.filter((v) => v.estado === 'Disponible')
      .map((v) => ({ ...v, dist: distanceKm([lat, lon], cityCoords(v.ciudad)) })).sort((a, b) => a.dist - b.dist).slice(0, 4))
    setCentro([lat, lon])
  }
  const gps = () => {
    if (!('geolocation' in navigator)) return
    setUbicando(true)
    navigator.geolocation.getCurrentPosition((p) => { buscar(p.coords.latitude, p.coords.longitude); setUbicando(false) }, () => setUbicando(false))
  }
  const porCiudad = () => { if (!texto.trim()) return; const c = CITY_COORDS[titleCase(texto)] || cityCoords(texto); buscar(c[0], c[1]) }

  return (
    <div>
      <Encabezado titulo="Mapa de la flota" descripcion="Dónde están los sustitutos y cuál disponible queda más cerca." />
      <div className="grid lg:grid-cols-[1fr_320px] gap-4">
        <div className="h-[560px] rounded-tarjeta overflow-hidden border border-borde shadow-tarjeta">
          <Lienzo ciudades={ciudades} centro={centro} />
        </div>
        <div className="flex flex-col gap-4">
          <Tarjeta className="p-4">
            <p className="text-sm font-bold text-tinta flex items-center gap-2 mb-3"><Crosshair className="size-4 text-menta-600" /> Encontrar disponible</p>
            <Boton variante="secundario" className="w-full" onClick={gps} cargando={ubicando}>{!ubicando && <LocateFixed className="size-4" />} Usar mi ubicación</Boton>
            <div className="flex gap-2 mt-2">
              <Entrada value={texto} onChange={(e) => setTexto(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && porCiudad()} placeholder="O escribe una ciudad…" aria-label="Ciudad" />
              <Boton tamano="icono" className="h-10 w-10 shrink-0" onClick={porCiudad} aria-label="Buscar"><Search className="size-4" /></Boton>
            </div>
            {cercanos.length > 0 && (
              <ul className="mt-3 flex flex-col gap-2">
                {cercanos.map((v) => (
                  <li key={v.placa} className="flex items-center justify-between p-2.5 rounded-control border border-menta-200 bg-menta-50">
                    <div className="min-w-0"><p className="font-mono font-bold text-sm text-tinta">{v.placa}</p><p className="text-[11px] text-tinta-suave truncate">{v.modelo}</p></div>
                    <div className="text-right shrink-0"><p className="text-[11px] font-bold text-menta-800">{v.ciudad}</p><p className="text-[11px] text-tinta-suave font-mono">{Math.round(v.dist)} km</p></div>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
          <Tarjeta className="p-4 flex-1">
            <p className="text-sm font-bold text-tinta mb-2">Por ciudad</p>
            <ul className="flex flex-col divide-y divide-borde">
              {ciudades.map((c) => (
                <li key={c.ciudad}>
                  <button onClick={() => setCentro(c.coords)} className="w-full flex items-center gap-2 py-2 text-left hover:bg-fondo -mx-2 px-2 rounded-lg">
                    <MapPin className="size-4 text-tinta-tenue" />
                    <span className="flex-1 text-sm text-tinta">{c.ciudad}</span>
                    <Num n={c.disponibles} color={estadoUI('Disponible').color} t="Disponibles" />
                    <Num n={c.conCliente} color={estadoUI('Asignado').color} t="Con cliente" />
                    <Num n={c.taller} color={estadoUI('Taller').color} t="En taller" />
                  </button>
                </li>
              ))}
            </ul>
          </Tarjeta>
        </div>
      </div>
    </div>
  )
}

const Num = ({ n, color, t }: { n: number; color: string; t: string }) => (
  <span title={t} className="min-w-6 h-6 px-1.5 rounded-md text-[11px] font-extrabold grid place-items-center" style={{ color, background: `${color}14`, border: `1px solid ${color}40` }}>{n}</span>
)
