import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import Link from 'next/link'

import { authOptions } from '@/lib/auth'
import { env } from '@/lib/env'
import { enlaceSolicitarCodigoPromocional } from '@/lib/constantes'
import { urlAbrirCorreo } from '@/lib/correo'
import { numeroPlataforma } from '@/lib/whatsapp'
import { obtenerEstadoPanel, obtenerMetricasPanel } from '@/services/panel'
import { PanelNavbar } from '@/components/panel/PanelNavbar'
import { PanelPasos } from '@/components/panel/PanelPasos'
import { CompartirPerfil } from '@/components/panel/CompartirPerfil'
import { DashboardMetricas } from '@/components/panel/DashboardMetricas'

export const metadata: Metadata = {
  title: 'Mi panel',
  // Header con noindex en next.config, pero el título tampoco debe indexarse.
  robots: { index: false, follow: false },
}

/**
 * Panel del profesional.
 *
 * `dynamic = 'force-dynamic'` porque es una página autenticada: si se
 * cacheara, el contenido del panel de una persona se le serviría a otra.
 *
 * El control de rol real está en el middleware (rápido, sin base) y se repite
 * acá contra la sesión del servidor. La duplicación es intencional: el
 * middleware puede tener un token desactualizado, y acá no.
 */
export const dynamic = 'force-dynamic'

export default async function PanelPage(): Promise<React.ReactElement> {
  const session = await getServerSession(authOptions)
  const estado = await obtenerEstadoPanel(session?.user.id ?? '')

  let metricas
  if (estado.existePerfil && estado.perfil) {
    metricas = await obtenerMetricasPanel(estado.perfil.id)
  }

  const urlPerfil = estado.perfil?.slug
    ? `${env.NEXTAUTH_URL.replace(/\/+$/, '')}/p/${estado.perfil.slug}`
    : null

  // Número de la plataforma para la ayuda por WhatsApp. Puede estar vacío
  // en desarrollo (mock): en ese caso la ayuda va a /soporte en vez de
  // apuntar a un wa.me/ roto.
  const numeroAyuda = numeroPlataforma()

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className='bg-noa-navy text-noa-ink py-4'>
        <div className='mx-auto max-w-6xl px-4'>
          <p className="text-sm font-black uppercase tracking-widest text-noa-mist">Mi panel</p>
          <h1 className="mt-1 text-title font-black uppercase text-ink">
            Hola{estado.perfil ? `, ${estado.perfil.nombre}` : ''}
          </h1>
          {urlPerfil && <CompartirPerfil url={urlPerfil} />}
        </div>
      </header>

      {estado.existePerfil && estado.mostrarSolicitarCodigo && (
        <div className="mb-6 border-[3px] border-ink bg-paper p-4">
          <p className="font-bold">Ya verificaste tu email y tu WhatsApp.</p>
          <p className="mt-1 text-sm">
            Si te inscribiste, pedinos el código promocional de lanzamiento por WhatsApp y lo
            cargás en Suscripción.
          </p>
          <a
            href={enlaceSolicitarCodigoPromocional()}
            target="_blank"
            rel="noreferrer noopener"
            className="btn-whatsapp mt-4"
          >
            Solicitar código promocional
          </a>
        </div>
      )}

      {estado.existePerfil && estado.promoReservada && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
          <p className="font-bold">Tenés una promo reservada.</p>
          <p className="text-sm mt-1">Verificá tu email y WhatsApp para activarla.</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a
              href={urlAbrirCorreo(estado.email)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-secundario"
            >
              Abrir mi correo
            </a>
            <Link href="/panel/whatsapp" className="btn-whatsapp">
              Verificar WhatsApp
            </Link>
            <Link href="/reenviar-verificacion" className="underline self-center">
              Reenviar email
            </Link>
            {numeroAyuda ? (
              <a
                href={`https://wa.me/${numeroAyuda}?text=${encodeURIComponent('Hola, necesito ayuda con mi perfil en PoliserviciosNOA')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline self-center"
              >
                Ayuda por WhatsApp
              </a>
            ) : (
              <Link href="/soporte" className="underline self-center">
                Ayuda
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <PanelNavbar />

        <div className="min-w-0">
          {!estado.existePerfil && (
            <p className="error">
              Tu cuenta no tiene un perfil asociado. Escribinos y lo revisamos.
            </p>
          )}

          {estado.existePerfil && estado.pasos.length > 0 && (
            <PanelPasos pasos={estado.pasos} />
          )}

          {estado.existePerfil && estado.pasos.length === 0 && estado.perfil && (
            <div className="exito">
              <p className="font-bold">Tu perfil está publicado y visible en las búsquedas.</p>
              {estado.perfil.slug && (
                <p className="mt-2">
                  Tu URL pública: <span className="font-mono">/p/{estado.perfil.slug}</span>
                </p>
              )}
            </div>
          )}

          {estado.existePerfil && estado.perfil && metricas && (
            <section className="mt-8">
              <h2 className="text-lg font-black uppercase mb-4">Tu resumen</h2>
              <DashboardMetricas
                corazones={metricas.corazones}
                clicsWhatsapp30d={metricas.clicsWhatsapp30d}
                visitas30d={metricas.visitas30d}
                visitasTotal={metricas.visitasTotal}
                evolucion={metricas.evolucion}
                maximoEvolucion={metricas.maximoEvolucion}
                suscripcion={metricas.suscripcion}
                precioVigente={metricas.precioVigente}
              />
            </section>
          )}
        </div>
      </div>
    </div>
  )
}