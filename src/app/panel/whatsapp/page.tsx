import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth'
import { puedeSolicitarCodigoPromocional } from '@/lib/constantes'
import { decryptField } from '@/lib/db/encrypt'
import { prisma } from '@/lib/prisma'
import { PanelNavbar } from '@/components/panel/PanelNavbar'
import { VerificarWhatsApp } from '@/components/panel/VerificarWhatsApp'
import { numeroPlataforma } from '@/lib/whatsapp'

export const metadata: Metadata = {
  title: 'Verificar WhatsApp',
  robots: { index: false, follow: false },
}

/**
 * Verificación del número de WhatsApp.
 *
 * Es requisito de pago (`evaluarRequisitosPago`), no de publicación:
 * `evaluarPublicacion` no lo exige, pero sin WhatsApp verificado el perfil no
 * puede pagar la suscripción por el flujo autoservicio ni habilitar el contacto.
 */
export const dynamic = 'force-dynamic'

export default async function PaginaWhatsApp(): Promise<React.ReactElement> {
  const sesion = await getServerSession(authOptions)

  const perfil = sesion?.user?.id
    ? await prisma.profile.findUnique({
        where: { userId: sesion.user.id },
        select: {
          whatsappE164: true,
          whatsappVerifiedAt: true,
          user: { select: { emailVerified: true } },
          subscription: { select: { status: true, pendingCouponCode: true } },
        },
      })
    : null

  // Al verificar, esta misma pantalla recarga y muestra el botón de pedir el
  // código. La regla es la compartida: sin email verificado no se pide nada.
  const mostrarSolicitarCodigo =
    perfil !== null &&
    puedeSolicitarCodigoPromocional({
      emailVerificado: perfil.user.emailVerified !== null,
      whatsappVerificado: perfil.whatsappVerifiedAt !== null,
      promoReservada: perfil.subscription?.pendingCouponCode != null,
      suscripcionActiva: perfil.subscription?.status === 'ACTIVE',
    })

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <header className='bg-noa-navy text-noa-ink py-4'>
        <div className='mx-auto max-w-6xl px-4'>
          <h1 className='text-2xl font-extrabold text-ink'>Verificar WhatsApp</h1>
          <p className='mt-2 max-w-prose text-lg leading-relaxed'>Confirmá que el número que cargaste es tuyo. Sin esto nadie te puede contactar.</p>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <PanelNavbar />

        <div className="min-w-0">
          {perfil ? (
            <VerificarWhatsApp
              numeroActual={decryptField(perfil.whatsappE164) ?? ''}
              verificado={perfil.whatsappVerifiedAt !== null}
              mostrarSolicitarCodigo={mostrarSolicitarCodigo}
              numeroPlataforma={numeroPlataforma()}
            />
          ) : (
            <div className="tarjeta p-8">
              <p className="error">No encontramos tu perfil. Escribinos y lo revisamos.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}