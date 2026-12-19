import type { Metadata, Viewport } from 'next'
import { Toaster } from 'sonner'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'Flota Rentandes', template: '%s · Flota Rentandes' },
  description: 'Centro de gestión de activos Rentandes',
  icons: { icon: '/favicon.png', apple: '/apple-touch-icon.png' },
}
export const viewport: Viewport = { themeColor: '#003633', width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-CO">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Open+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="antialiased min-h-dvh">
        {children}
        <Toaster position="bottom-center" richColors closeButton />
      </body>
    </html>
  )
}
