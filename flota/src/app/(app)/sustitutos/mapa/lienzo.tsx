'use client'
import { useEffect } from 'react'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { CiudadMapa } from './vista'

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
const caja = (n: number, color: string) => `<span style="min-width:22px;height:22px;padding:0 4px;border-radius:6px;background:${color}14;color:${color};border:1px solid ${color}55;font:800 11px/22px 'Open Sans',sans-serif;text-align:center">${n}</span>`

function icono(c: CiudadMapa) {
  const html = `<div style="display:flex;flex-direction:column;align-items:center;gap:4px;background:#fff;border-radius:12px;border:1px solid #d6e2e0;box-shadow:0 8px 20px -6px rgb(0 54 51/.35);padding:6px 8px;width:96px">
    <div style="font:700 11px 'Montserrat',sans-serif;color:#003633;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%">${esc(c.ciudad)}</div>
    <div style="display:flex;gap:4px">${caja(c.disponibles, '#10b981')}${caja(c.conCliente, '#2563eb')}${caja(c.taller, '#dc2626')}</div></div>`
  return L.divIcon({ html, className: '', iconSize: [96, 56], iconAnchor: [48, 56], popupAnchor: [0, -56] })
}

function Volar({ centro }: { centro: [number, number] | null }) {
  const map = useMap()
  useEffect(() => { if (centro) map.flyTo(centro, 8, { duration: 0.8 }) }, [centro, map])
  return null
}

export default function Lienzo({ ciudades, centro }: { ciudades: CiudadMapa[]; centro: [number, number] | null }) {
  return (
    <MapContainer center={[6.6, -74.6]} zoom={6} style={{ height: '100%', width: '100%' }}>
      <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Volar centro={centro} />
      {ciudades.map((c) => (
        <Marker key={c.ciudad} position={c.coords} icon={icono(c)}>
          <Popup minWidth={240}>
            <p style={{ fontWeight: 700, marginBottom: 6 }}>{c.ciudad} · {c.vehiculos.length} vehículos</p>
            <div style={{ maxHeight: 200, overflowY: 'auto' }}>
              {c.vehiculos.map((v) => (
                <div key={v.placa} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 0', borderBottom: '1px solid #eef3f2' }}>
                  <b style={{ fontFamily: 'monospace' }}>{v.placa}</b><span style={{ color: '#5b7472', fontSize: 11 }}>{v.estado === 'Asignado' ? v.cliente : v.estado}</span>
                </div>
              ))}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
