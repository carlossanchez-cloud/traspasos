import { renderDe } from '@/lib/dominio/renders'
import { urlArchivo } from '@/lib/urls'
import { cn } from '@/lib/cn'

// Foto real (si un admin la subio) o render del modelo. En Flota se usa `soloRender` para que todas las tarjetas
// se vean parejas; la foto real se ve en la ficha.
export function FotoVehiculo({ v, soloRender, className }: {
  v: { placa: string; modelo: string; tipo_vehiculo: string; foto_path?: string | null }; soloRender?: boolean; className?: string
}) {
  const src = v.foto_path && !soloRender ? urlArchivo(v.foto_path) : renderDe(v)
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={`${v.placa} ${v.modelo}`} loading="lazy" className={cn('object-contain', className)} />
}
