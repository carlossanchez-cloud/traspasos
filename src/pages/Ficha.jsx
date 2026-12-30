import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { ArrowLeft, DownloadSimple } from '@phosphor-icons/react'
import { formatDate, formatKM, isExpired, daysDiff, todayISO, STATUS_STYLE } from '../lib/format'
import { overallMtoPct } from '../lib/maintenance'
import { pdfOrientation, waitForImages } from '../lib/pdf'
import VehiclePhoto from '../components/VehiclePhoto'
import MaintenancePanel from '../components/MaintenancePanel'
import Spinner from '../components/Spinner'
import { ButtonSpinner } from '../components/Spinner'
import Row from '../components/Row'
import Toast from '../components/Toast'
import EstadoActualVehiculo from '../components/EstadoActualVehiculo'
import { useToast } from '../lib/useToast'

export default function Ficha() {
  const { id } = useParams()
  const [vehicle, setVehicle] = useState(null)
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const printRef = useRef(null)
  const { toast, notify, clear } = useToast()

  useEffect(() => {
    supabase.from('vehicles').select('*').eq('id', id).single()
      .then(({ data }) => { setVehicle(data); setLoading(false) })
  }, [id])

  const downloadPDF = async () => {
    setExporting(true)
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas-pro'),
        import('jspdf'),
      ])
      await waitForImages(printRef.current)
      const canvas = await html2canvas(printRef.current, { scale: 2, backgroundColor: '#ffffff', useCORS: true })
      const img = canvas.toDataURL('image/png')
      const pdf = new jsPDF({ orientation: pdfOrientation(canvas.width, canvas.height), unit: 'px', format: [canvas.width, canvas.height] })
      // jsPDF embeds a PNG's raw decoded pixels uncompressed unless told otherwise - a
      // ~150KB page was coming out as a 6-30MB PDF. 'FAST' applies real (lossless) Flate
      // compression to that raw stream.
      pdf.addImage(img, 'PNG', 0, 0, canvas.width, canvas.height, undefined, 'FAST')
      pdf.save(`Ficha_${vehicle.placa}.pdf`)
    } finally {
      setExporting(false)
    }
  }

  if (loading) return <Spinner label="Cargando ficha..." className="py-24" />
  if (!vehicle) return <p className="text-sm text-slate-500 text-center py-24">Vehículo no encontrado.</p>

  const style = STATUS_STYLE[vehicle.estado]
  const soatExpired = isExpired(vehicle.soat)
  const rtmExpired = isExpired(vehicle.rtm)
  const overall = overallMtoPct(vehicle.mto_detalle, vehicle.km_actual)
  const diasEnEstado = daysDiff(vehicle.fecha_estado || todayISO())
  const diasPrestado = vehicle.estado === 'Asignado' ? daysDiff(vehicle.fecha_inicio || todayISO()) : 0
  const diasRestantes = vehicle.estado === 'Asignado' ? daysDiff(todayISO(), vehicle.fecha_fin || todayISO()) : 0
  const vencido = diasRestantes < 0

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-5">
        <Link to="/sustitutos" className="inline-flex items-center gap-1.5 h-9 -ml-2 px-2 rounded-lg text-sm font-semibold text-slate-600 hover:text-petroleo-800 hover:bg-white/70 transition-colors">
          <ArrowLeft weight="bold" className="w-4 h-4" aria-hidden="true" /> Volver a la flota
        </Link>
        <button onClick={downloadPDF} disabled={exporting} className="btn-secundario">
          {exporting ? <ButtonSpinner /> : <DownloadSimple weight="bold" className="w-4 h-4" aria-hidden="true" />}
          {exporting ? 'Generando...' : 'Descargar PDF'}
        </button>
      </div>

      <div ref={printRef} className="panel overflow-hidden">
        <div className="bg-gradient-to-b from-white to-petroleo-50/80 border-b border-slate-100 px-6 pt-6 pb-2 flex justify-center">
          <VehiclePhoto vehicle={vehicle} className="w-full h-32" />
        </div>
        <div className="p-6">
        <div className="flex items-start justify-between pb-4 mb-4 border-b border-slate-100">
          <div>
            <h1 className="font-mono font-extrabold text-[1.75rem] leading-tight tracking-wide text-petroleo-800">{vehicle.placa}</h1>
            <p className="text-sm text-slate-600">{vehicle.modelo} &middot; {vehicle.tipo_vehiculo}</p>
          </div>
          <div className="text-right shrink-0">
            <img src="/rentandes-logo.png" alt="rentandes" className="h-5 w-auto mb-2 ml-auto" />
            <span className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full border ${style.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} aria-hidden="true" />{vehicle.estado}
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-x-8">
          <div>
            <p className="subtitulo mb-1">Ubicación y asignación</p>
            <Row label="Ciudad" value={vehicle.ciudad} />
            {vehicle.estado === 'Asignado' ? (
              <>
                <Row label="Cliente" value={vehicle.cliente || '-'} />
                <Row label="Admin de flota" value={vehicle.admin_flota || '-'} />
                <Row label="Placa sustituida" value={vehicle.placa_sustituida || '-'} />
                <Row label="Desde" value={formatDate(vehicle.fecha_inicio)} />
                <Row label="Hasta" value={formatDate(vehicle.fecha_fin)} warn={isExpired(vehicle.fecha_fin)} />
                <Row label="Prestado" value={`${diasPrestado} d`} />
                <Row label={vencido ? 'Vencido hace' : 'Faltan'} value={`${Math.abs(diasRestantes)} d`} warn={vencido} />
              </>
            ) : (
              <Row label={vehicle.estado === 'Taller' ? 'Tiempo en taller' : 'Días disponible'} value={`${diasEnEstado} d`} />
            )}
          </div>
          <div>
            <p className="subtitulo mb-1 mt-4 sm:mt-0">Estado del vehículo</p>
            <Row label="Kilometraje" value={formatKM(vehicle.km_actual)} />
            <Row label="Combustible" value={vehicle.nivel_combustible} />
            <Row label="SOAT vence" value={formatDate(vehicle.soat)} warn={soatExpired} />
            <Row label="RTM vence" value={formatDate(vehicle.rtm)} warn={rtmExpired} />
            <Row label="Desgaste general" value={`${overall}%`} warn={overall >= 90} />
          </div>
        </div>

        {vehicle.observaciones && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <p className="subtitulo mb-1">Observaciones</p>
            <p className="text-sm text-slate-600">{vehicle.observaciones}</p>
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-slate-100">
          <MaintenancePanel detalle={vehicle.mto_detalle} kmActual={vehicle.km_actual} onChange={() => {}} readOnly />
        </div>

        <EstadoActualVehiculo vehiculo={vehicle} notify={notify} />
        </div>
      </div>
      <Toast {...toast} onClose={clear} />
    </div>
  )
}
