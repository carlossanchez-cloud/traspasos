import { inspeccionPorId } from '@/server/servicios/inspecciones'
import { plano } from '@/lib/plano'
import { InspeccionPublicaVista } from './vista'

export const metadata = { title: 'Firma de la inspección · Rentandes', robots: { index: false } }

export default async function PaginaInspeccionPublica({ params }: { params: Promise<{ id: string }> }) {
  const i = await inspeccionPorId((await params).id)
  if (!i || i.eliminada_en) {
    return (
      <div className="min-h-dvh grid place-items-center bg-fondo p-6">
        <div className="max-w-sm w-full bg-superficie border border-borde rounded-tarjeta shadow-tarjeta p-8 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/rentandes-logo.png" alt="rentandes" className="h-7 mx-auto mb-5" />
          <p className="font-bold text-tinta mb-1">Este enlace no es válido</p>
          <p className="text-sm text-tinta-suave">Pide a tu asesor de Rentandes que te comparta el enlace de la inspección nuevamente.</p>
        </div>
      </div>
    )
  }
  // Al cliente no le llegan datos internos.
  const { creada_por: _c, creada_por_email: _e, ...publica } = i
  return <InspeccionPublicaVista inspeccion={plano(publica)} />
}
