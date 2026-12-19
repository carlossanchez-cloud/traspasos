'use client'
import { useMemo, useState } from 'react'
import { Car, CheckCircle2, ClipboardList, Plus, Search, UserRound, Wrench } from 'lucide-react'
import { Boton } from '@/components/ui/boton'
import { Entrada, Selector } from '@/components/ui/campo'
import { Encabezado, Indicador, Vacio } from '@/components/ui/varios'
import { GraficasFlota } from '@/components/vehiculos/graficas-flota'
import { TarjetaVehiculo } from '@/components/vehiculos/tarjeta-vehiculo'
import { FormularioVehiculo, type FormVehiculo } from '@/components/vehiculos/formulario-vehiculo'
import { RevisarRecepcion } from '@/components/vehiculos/revisar-recepcion'
import { actasDeAsignacion } from '@/lib/dominio/ciclosActas'

const ESTADOS = ['Disponible', 'En proceso de entrega', 'Asignado', 'En proceso de recepción', 'Taller']
const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

export function FlotaVista({ vehiculos, ciudades, actas, esAdmin, buscarInicial = '' }: { vehiculos: any[]; ciudades: string[]; actas: any[]; esAdmin: boolean; buscarInicial?: string }) {
  const [ciudad, setCiudad] = useState('Todas')
  const [estado, setEstado] = useState('Todos')
  const [buscar, setBuscar] = useState(buscarInicial)
  const [editar, setEditar] = useState<FormVehiculo | null>(null)
  const [formAbierto, setFormAbierto] = useState(false)
  const [revisando, setRevisando] = useState<any>(null)

  const enCiudad = useMemo(() => (ciudad === 'Todas' ? vehiculos : vehiculos.filter((v) => v.ciudad === ciudad)), [vehiculos, ciudad])
  const filtrados = useMemo(() => {
    const q = normal(buscar.trim())
    return enCiudad.filter((v) => (estado === 'Todos' || v.estado === estado)
      && (!q || [v.placa, v.modelo, v.cliente, v.admin_flota].some((x) => x && normal(x).includes(q))))
  }, [enCiudad, estado, buscar])
  const cuenta = (f: (v: any) => boolean) => enCiudad.filter(f).length

  const abrir = (v: FormVehiculo | null) => { setEditar(v); setFormAbierto(true) }

  return (
    <div>
      <Encabezado titulo="Flota de sustitutos" descripcion="Estado de cada vehículo, asignaciones y actas en curso."
        acciones={esAdmin && <Boton onClick={() => abrir(null)}><Plus className="size-4" /> Nuevo vehículo</Boton>} />

      {/* Contadores y filtros quedan fijos arriba al bajar (en computador). */}
      <div className="md:sticky md:top-0 z-20 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 pt-2 pb-3 mb-4 bg-fondo/95 backdrop-blur md:border-b md:border-borde">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mb-2">
          <Indicador etiqueta={ciudad === 'Todas' ? 'Total flota' : `Flota ${ciudad}`} valor={enCiudad.length} icono={Car} />
          <Indicador etiqueta="Disponibles" valor={cuenta((v) => v.estado === 'Disponible')} icono={CheckCircle2} tono="menta" />
          <Indicador etiqueta="En proceso" valor={cuenta((v) => v.estado.startsWith('En proceso'))} icono={ClipboardList} tono="ambar" />
          <Indicador etiqueta="Asignados" valor={cuenta((v) => v.estado === 'Asignado')} icono={UserRound} tono="azul" />
          <Indicador etiqueta="En taller" valor={cuenta((v) => v.estado === 'Taller')} icono={Wrench} tono="rojo" />
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-tinta-tenue" />
            <Entrada value={buscar} onChange={(e) => setBuscar(e.target.value)} placeholder="Buscar placa, modelo, cliente o administrador…" className="pl-9" aria-label="Buscar" />
          </div>
          <Selector value={ciudad} onChange={(e) => setCiudad(e.target.value)} className="sm:w-44" aria-label="Ciudad">
            <option>Todas</option>{ciudades.map((c) => <option key={c}>{c}</option>)}
          </Selector>
          <Selector value={estado} onChange={(e) => setEstado(e.target.value)} className="sm:w-56" aria-label="Estado">
            <option>Todos</option>{ESTADOS.map((e) => <option key={e}>{e}</option>)}
          </Selector>
        </div>
      </div>

      <GraficasFlota vehiculos={enCiudad} />

      {filtrados.length === 0 ? (
        <Vacio icono={Car} titulo="Sin vehículos para este filtro">Cambia la ciudad, el estado o la búsqueda.</Vacio>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtrados.map((v) => (
            <TarjetaVehiculo key={v.id} v={v} hechas={actasDeAsignacion(v, actas)} esAdmin={esAdmin}
              onAbrir={() => abrir(v)} onRevisar={() => setRevisando(v)} />
          ))}
        </div>
      )}

      <FormularioVehiculo abierto={formAbierto} inicial={editar} ciudades={ciudades} soloLectura={!esAdmin} onCerrar={() => setFormAbierto(false)} />
      <RevisarRecepcion vehiculo={revisando} actas={actas} onCerrar={() => setRevisando(null)} />
    </div>
  )
}
