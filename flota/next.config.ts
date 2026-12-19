import type { NextConfig } from 'next'
import { fileURLToPath } from 'node:url'

// Esta carpeta es la raíz del proyecto (el repositorio tiene otro package-lock.json más arriba, de la app anterior).
const raiz = fileURLToPath(new URL('.', import.meta.url))

const config: NextConfig = {
  output: 'standalone', // imagen Docker liviana (ver Dockerfile)
  outputFileTracingRoot: raiz,
  turbopack: { root: raiz },
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: '30mb' } }, // actas con fotos del recorrido
}

export default config
