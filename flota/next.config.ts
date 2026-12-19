import type { NextConfig } from 'next'

const config: NextConfig = {
  output: 'standalone', // imagen Docker liviana (ver Dockerfile)
  devIndicators: false,
  experimental: { serverActions: { bodySizeLimit: '30mb' } }, // actas con fotos del recorrido
}

export default config
