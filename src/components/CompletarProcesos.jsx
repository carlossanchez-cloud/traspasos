import { useState } from 'react'
import { supabase } from '../lib/supabaseClient'
import { cargarDatos, planCompletar, completarProcesos } from '../lib/completarProcesos'
import { avisarPendientes } from '../lib/usePendientes'
import { ButtonSpinner } from './Spinner'

// Tarjeta de Administrador para dejar los datos de prueba sin nada a medias (ver lib/completarProcesos.js).
// Primero muestra qué va a hacer; solo al confirmar cambia algo.
export default function CompletarProcesos({ notify }) {
  const [plan, setPlan] = useState(null)
  const [estado, setEstado] = useState(null) // 'revisando' | texto del avance mientras completa
  const [resultado, setResultado] = useState(null)

  const revisar = async () => {
    setEstado('revisando'); setResultado(null)
    try {
      const { vehiculos, actas } = await cargarDatos(supabase)
      setPlan(planCompletar(vehiculos, actas))
    } catch (e) {
      notify('No se pudo revisar: ' + e.message, 'error')
    }
    setEstado(null)
  }

  const completar = async () => {
    setEstado('Empezando...')
    try {
      const r = await completarProcesos(supabase, setEstado)
      setResultado(r); setPlan(null)
      notify(r.errores.length ? `Listo, con ${r.errores.length} problema(s): revisa el detalle.` : 'Listo: no quedó ningún proceso pendiente.', r.errores.length ? 'error' : 'success')
    } catch (e) {
      notify('No se pudo completar: ' + e.message, 'error')
    }
    setEstado(null)
    avisarPendientes()
  }

  const placas = (lista) => lista.map((v) => v.placa).join(', ')
  const linea = (n, texto, detalle) => n > 0 && (
    <li className="py-2 border-b border-slate-100 last:border-0">
      <p className="text-sm text-slate-700"><strong className="text-slate-900">{n}</strong> {texto}</p>
      {detalle && <p className="text-xs text-slate-500 font-mono mt-0.5 break-words">{detalle}</p>}
    </li>
  )
  const trabajando = estado && estado !== 'revisando'

  return (
    <section className="panel p-6 mt-5">
      <h2 className="text-[15px] font-bold text-petroleo-800 mb-1">Datos de prueba: completar procesos pendientes</h2>
      <p className="text-xs text-slate-500 mb-3">
        Termina lo que quedó a medias, como si el cliente hubiera firmado, para que ningún vehículo quede en proceso y
        se puedan probar los flujos completos. Las actas que se crean o se firman dicen que son automáticas (sin fotos).
        No se borra nada.
      </p>

      {!plan && !trabajando && (
        <button onClick={revisar} disabled={!!estado} className="btn-secundario">
          {estado === 'revisando' && <ButtonSpinner />} Revisar qué falta
        </button>
      )}

      {plan && !trabajando && (plan.total === 0 ? (
        <p className="text-sm rounded-lg px-3 py-2 bg-emerald-50 text-emerald-800 border border-emerald-200">No hay procesos pendientes: todo está completo.</p>
      ) : (
        <>
          <ul className="rounded-lg border border-slate-200 px-3 mb-3">
            {linea(plan.sinFirma.length, `acta(s) sin firma del cliente → se firman con "Firma automática"`, plan.sinFirma.map((a) => `${a.placa} (${a.tipo === 'Entrega' ? 'entrega' : 'recibido'})`).join(', '))}
            {linea(plan.aAsignado.length, 'vehículo(s) en proceso de entrega → quedan Asignados', placas(plan.aAsignado))}
            {linea(plan.aDisponible.length, 'vehículo(s) devueltos o en proceso de recepción → quedan Disponibles (recepción aceptada)', placas(plan.aDisponible))}
            {linea(plan.crearEntrega.length, 'vehículo(s) sin acta de entrega → se les crea, para poder hacerles el recibido', placas(plan.crearEntrega))}
            {linea(plan.crearRecibido.length, 'vehículo(s) ya devueltos, disponibles o en taller con una entrega sin cerrar → se cierra con un recibido automático', plan.crearRecibido.map((x) => x.vehiculo.placa).join(', '))}
          </ul>
          <div className="flex justify-end gap-2">
            <button onClick={() => setPlan(null)} className="btn-secundario">Cancelar</button>
            <button onClick={completar} className="btn-primario">Completar todo</button>
          </div>
        </>
      ))}

      {trabajando && (
        <p className="flex items-center gap-2 text-sm text-amber-800"><ButtonSpinner /> {estado}</p>
      )}

      {resultado && (
        <div className="mt-3 text-sm rounded-lg px-3 py-2 bg-slate-50 border border-slate-200 text-slate-700">
          <p className="font-bold mb-1">Resultado</p>
          <p>
            {resultado.hecho.firmadas} acta(s) firmada(s), {resultado.hecho.entregasCreadas} entrega(s) y {resultado.hecho.recibidosCreados} recibido(s)
            creados, {resultado.hecho.recepcionesAceptadas} recepción(es) aceptada(s).
          </p>
          <p className="mt-1">
            La flota quedó: {Object.entries(resultado.flota).map(([e, n]) => `${n} ${e}`).join(' · ')}.
          </p>
          {resultado.errores.length > 0 && (
            <ul className="mt-2 text-xs text-red-700 list-disc pl-4">{resultado.errores.map((e) => <li key={e}>{e}</li>)}</ul>
          )}
        </div>
      )}
    </section>
  )
}
