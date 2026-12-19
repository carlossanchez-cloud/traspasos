// Siluetas guia del recorrido de fotos (trazo blanco sobre la camara). Las diagonales del otro lado se espejan.
const S = (n: string) => `/img/siluetas/${n}.png`
export const IMAGEN: Record<string, [string, boolean]> = {
  'delantera-izquierda': [S('diagonal-delantera'), false],
  'delantera-derecha': [S('diagonal-delantera'), true],
  'trasera-derecha': [S('diagonal-trasera'), false],
  'trasera-izquierda': [S('diagonal-trasera'), true],
  habitaculo: [S('habitaculo'), false],
  tablero: [S('tablero'), false],
}
export const precargarSiluetas = () => Object.values(IMAGEN).forEach(([src]) => { new Image().src = src })
