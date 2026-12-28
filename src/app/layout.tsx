import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import { Inter, Manrope } from 'next/font/google'

import { ProveedorSesion } from '@/components/auth/ProveedorSesion'
import { BarraInferiorMovil } from '@/components/home/mobile/BarraInferiorMovil'
import { CabeceraMovilGlobal } from '@/components/layout/CabeceraMovilGlobal'
import { Footer } from '@/components/layout/Footer'
import { Header } from '@/components/layout/Header'
import { ServiceWorkerRegister } from '@/components/legales/ServiceWorkerRegister'
import { cn } from '@/lib/cn'
import { NOMBRE_PAGINA, SITIO_URL } from '@/lib/constantes'
import { env } from '@/lib/env'
import { anunciosHabilitados } from '@/lib/anuncios'

import './globals.css'

/**
 * Tipografías del sistema visual.
 *
 * `next/font` las descarga en el build y las sirve desde el propio dominio:
 * no hay pedido a Google en tiempo de ejecución ni cambio de fuente visible.
 * Manrope para titulares, Inter para texto.
 */
const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
})

const manrope = Manrope({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

/**
 * Metadata raíz.
 *
 * El template `%s` es lo que hace que cada página tenga su propio título sin
 * declararlo completo. `title.default` aparece cuando una página no define
 * título.
 *
 * `metadataBase` es obligatorio para que las URLs de Open Graph sean
 * absolutas: sin esto, WhatsApp y Facebook muestran la imagen como relativa y
 * no la renderizan.
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITIO_URL),
  title: {
    default: `${NOMBRE_PAGINA} — Encontrá un profesional en toda la Argentina`,
    template: `%s | ${NOMBRE_PAGINA}`,
  },
  description:
    'Plomeros, electricistas, beauty, fletes, clases y más en toda la Argentina. ' +
    'Contactá directo por WhatsApp.',
  keywords: [
    'poliservicios',
    'profesionales Tucumán',
    'plomero Tucumán',
    'electricista Salta',
    'servicios Jujuy',
    'oficios Argentina',
  ],
  openGraph: {
    type: 'website',
    locale: 'es_AR',
    siteName: NOMBRE_PAGINA,
    images: [
      {
        url: '/opengraph-image',
        width: 1200,
        height: 630,
        alt: `${NOMBRE_PAGINA} — Profesionales en toda la Argentina`,
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    images: ['/opengraph-image'],
  },
  robots: {
    index: true,
    follow: true,
  },
}

export const viewport: Viewport = {
  themeColor: '#0159de',
  width: 'device-width',
  initialScale: 1,
  // Sin zoom bloqueado: impedirlo rompe la accesibilidad para quien necesita
  // ampliar el texto.
  maximumScale: 5,
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}): React.ReactElement {
  const googleHabilitado = Boolean(env.google.clientId && env.google.clientSecret)

  return (
    <html lang="es-AR" className={cn(inter.variable, manrope.variable)}>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <link
          rel="apple-touch-icon"
          sizes="180x180"
          href="/apple-touch-icon.png"
        />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <meta name="apple-mobile-web-app-title" content="PoliserviciosNOA" />
        {anunciosHabilitados() && (
          <Script
            id="adsense"
            strategy="afterInteractive"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${process.env.NEXT_PUBLIC_ADSENSE_CLIENT}`}
            crossOrigin="anonymous"
          />
        )}
      </head>
      <body className={cn('flex min-h-screen flex-col bg-surface')}>
        <ServiceWorkerRegister />
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:bg-ink focus:px-4 focus:py-3 focus:text-paper"
        >
          Saltar al contenido
        </a>

        <ProveedorSesion>
          <Header googleHabilitado={googleHabilitado} />
          <CabeceraMovilGlobal />

          <main id="contenido" className="flex-1">
            {children}
          </main>

          <Footer />
          <BarraInferiorMovil googleHabilitado={googleHabilitado} />
        </ProveedorSesion>
      </body>
    </html>
  )
}