import { actaPorId } from '@/server/servicios/actas'
import { plano } from '@/lib/plano'
import { ActaPublicaVista } from './vista'

export const metadata = { title: 'Firma del acta · Rentandes', robots: { index: false } }

// Enlace que recibe el cliente (misma ruta que la app anterior, para que los enlaces ya enviados sigan sirviendo).
export default async function PaginaActaPublica({ params }: { params: Promise<{ id: string }> }) {
  const a = await actaPorId((await params).id)
  if (!a || a.eliminada_en) {
    return (
      <div className="min-h-dvh grid place-items-center bg-fondo p-6">
        <div className="max-w-sm w-full bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rentandes-logo.png" alt="rentandes" className="h-7 mx-auto mb-5" />
          <p className="font-bold text-tinta mb-1">Este enlace no es válido</p>
          <p className="text-sm text-tinta-suave">Pide a tu gestor de flota que te comparta el enlace del acta nuevamente.</p>
        </div>
      </div>
    )
  }
  // Al cliente no le llegan datos internos (quien la creo, etc.).
  const { creada_por: _c, eliminada_por_email: _e, ...publica } = a
  return <ActaPublicaVista acta={plano(publica)} />
}
