import type { Metadata } from 'next'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'

import { PedirCodigoPromocional } from '@/components/panel/PedirCodigoPromocional'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export const metadata: Metadata = {
  title: 'Solicitar código promocional',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/**
 * Último paso del alta: pedir el código promocional por WhatsApp.
 *
 * Es una pantalla propia y no un aviso del panel porque el panel recién se
 * abre cuando el código está cargado. `PedirCodigoPromocional` maneja los dos
 * momentos (pedir y luego cargar) con un solo botón.
 */
export default async function PaginaSolicitarCodigo(): Promise<React.ReactElement> {
  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.id) {
    redirect('/login?callbackUrl=/solicitar-codigo-promocional')
  }

  const perfil = await prisma.profile.findUnique({
    where: { userId: sesion.user.id },
    select: {
      whatsappVerifiedAt: true,
      user: { select: { emailVerified: true } },
      subscription: { select: { id: true } },
    },
  })

  if (!perfil) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
        <p className="error">No encontramos tu perfil. Escribinos y lo revisamos.</p>
      </div>
    )
  }

  // Mismo orden que el bloqueo del panel: no se saltea un paso.
  if (!perfil.user.emailVerified) redirect('/verificar-email')
  if (!perfil.whatsappVerifiedAt) redirect('/verificar-whatsapp')
  if (perfil.subscription !== null) redirect('/panel')

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
      <p className="text-sm font-bold uppercase tracking-widest text-ink">
        Código promocional
      </p>
      <h1 className="mt-2 text-title font-extrabold text-ink">
        Solicitá tu código promocional
      </h1>
      <p className="mt-4 text-lg leading-relaxed">
        Es el último paso del alta. Nos escribís por WhatsApp, te respondemos con el
        código y lo cargás en Suscripción.
      </p>

      <PedirCodigoPromocional />

      <p className="mt-10 text-sm text-muted">
        ¿Ya tenés el código?{' '}
        <Link href="/panel/suscripcion" className="font-bold underline">
          Ir a Suscripción
        </Link>
      </p>
    </div>
  )
}
