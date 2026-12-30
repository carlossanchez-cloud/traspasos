// Fotos de los tipos de recobro: Unsplash (licencia libre, uso comercial permitido).
// kilometraje: photo-1617695518447-1f230cd62f18 · finContrato: photo-1662577629898-484e7eb1d0d2
// correctivos: photo-1775590766345-c117265f0c1b · servicios: photo-1769641156615-5d561513b3fa
import kilometraje from '../../assets/recobros/kilometraje.webp'
import finContrato from '../../assets/recobros/fin-contrato.webp'
import correctivos from '../../assets/recobros/correctivos.webp'
import servicios from '../../assets/recobros/servicios.webp'

// `pos` = qué parte de la foto se ve cuando se recorta.
export const FOTOS = {
  kilometraje: { src: kilometraje, pos: 'object-[50%_55%]' },
  finContrato: { src: finContrato, pos: 'object-[42%_50%]' },
  correctivos: { src: correctivos, pos: 'object-[50%_45%]' },
  servicios: { src: servicios, pos: 'object-[50%_42%]' },
}
