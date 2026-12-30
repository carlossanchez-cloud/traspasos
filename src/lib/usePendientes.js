import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from './supabaseClient'
import { actasIncompletas } from './ciclosActas.js'

// Numeros rojos del menu: `solicitudes` que esperan asignacion (junto a "Asignaciones", solo administradores) y
// `actas` incompletas (junto a "Actas": entregas por llenar de vehiculos ya asignados y actas sin firma del
// cliente). Se vuelven a contar al cambiar de pantalla, cada minuto y cuando alguien avisa con
// avisarPendientes() (al enviar una solicitud, asignar un vehiculo o guardar o eliminar un acta).
const EVENTO = 'pendientes-cambiaron'
export const avisarPendientes = () => window.dispatchEvent(new Event(EVENTO))

// Solo las columnas que hacen falta para contar; si falta alguna (pasos SQL 21 o 25 sin correr), se trae todo.
const COLUMNAS_ACTA = 'id, tipo, placa, fecha, created_at, bloqueada, eliminada_en, acta_entrega_id'

async function contarActas() {
  const vehiculos = supabase.from('vehicles').select('placa, estado, fecha_inicio, fecha_estado').eq('estado', 'En proceso de entrega')
  const leerActas = (cols) => supabase.from('actas').select(cols).order('created_at', { ascending: false }).limit(300)
  let [{ data: v, error: ev }, { data: a, error: ea }] = await Promise.all([vehiculos, leerActas(COLUMNAS_ACTA)])
  if (ea) ({ data: a, error: ea } = await leerActas('*'))
  if (ev || ea) return null
  return actasIncompletas(v || [], (a || []).filter((x) => !x.eliminada_en)).total
}

export function usePendientes(isAdmin, activo = true) {
  const [n, setN] = useState({ solicitudes: 0, actas: 0 })
  const { pathname } = useLocation()
  useEffect(() => {
    if (!activo) return undefined
    let vivo = true
    const contar = async () => {
      const [sol, actas] = await Promise.all([
        isAdmin ? supabase.from('solicitudes').select('id', { count: 'exact', head: true }).eq('estado', 'Pendiente').then((r) => r.count) : 0,
        contarActas(),
      ])
      if (vivo) setN((prev) => ({ solicitudes: sol ?? prev.solicitudes, actas: actas ?? prev.actas }))
    }
    contar()
    const reloj = setInterval(contar, 60000)
    window.addEventListener(EVENTO, contar)
    return () => { vivo = false; clearInterval(reloj); window.removeEventListener(EVENTO, contar) }
  }, [isAdmin, activo, pathname])
  return activo ? { solicitudes: isAdmin ? n.solicitudes : 0, actas: n.actas } : { solicitudes: 0, actas: 0 }
}
