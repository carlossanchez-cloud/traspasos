import { Etiqueta } from '@/components/ui/etiqueta'

const TONO = { Borrador: 'neutro', 'Enviado al cliente': 'info', 'En gestión': 'aviso', Pagado: 'exito', Anulado: 'peligro' } as const
export const EstadoRecobro = ({ estado }: { estado: string }) => <Etiqueta tono={TONO[estado as keyof typeof TONO] ?? 'neutro'}>{estado}</Etiqueta>
