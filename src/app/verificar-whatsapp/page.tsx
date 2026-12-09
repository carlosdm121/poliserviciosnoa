import type { Metadata } from 'next'
import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'

import { ButtonLink } from '@/components/ui/Button'
import { VerificarWhatsApp } from '@/components/panel/VerificarWhatsApp'
import { authOptions } from '@/lib/auth'
import { puedeSolicitarCodigoPromocional } from '@/lib/constantes'
import { decryptField } from '@/lib/db/encrypt'
import { prisma } from '@/lib/prisma'
import { verificarPorEnlace } from '@/services/verificacion-whatsapp'

export const metadata: Metadata = {
  title: 'Verificar WhatsApp',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

function uno(valor: string | string[] | undefined): string {
  return typeof valor === 'string' ? valor : ''
}

/** Pantalla de un solo botón, para los estados sin acción pendiente. */
function Estado({
  titulo,
  texto,
  href,
  label,
}: {
  titulo: string
  texto: string
  href: string
  label: string
}): React.ReactElement {
  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
      <p className="text-sm font-bold uppercase tracking-widest text-ink">
        Verificación de WhatsApp
      </p>
      <h1 className="mt-2 text-title font-extrabold text-ink">{titulo}</h1>
      <p className="mt-4 text-lg leading-relaxed">{texto}</p>
      <div className="mt-8">
        <ButtonLink href={href} variante="primary" className="inline-flex items-center">
          {label}
        </ButtonLink>
      </div>
    </div>
  )
}

export default async function PaginaVerificarWhatsApp({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  // `token` es el parámetro que genera esta pantalla; `t` es el sufijo
  // dinámico que Meta concatena a la URL base de la plantilla de WhatsApp.
  // Sin aceptar los dos, el enlace que llega por WhatsApp no verifica nada.
  const token = uno(sp.token) || uno(sp.t)

  // Enlace enviado por WhatsApp: se valida y se vuelve al mismo paso sin
  // token, que ya lee el estado verificado de la base.
  if (token) {
    const estado = await verificarPorEnlace(token)

    if (estado === 'VERIFICADO' || estado === 'YA_VERIFICADO') {
      redirect('/verificar-whatsapp')
    }

    return (
      <Estado
        titulo={estado === 'VENCIDO' ? 'El enlace venció' : 'El enlace no es válido'}
        texto="Los enlaces duran unos minutos. Pedí uno nuevo y usalo apenas te llegue."
        href="/verificar-whatsapp"
        label="Pedir un enlace nuevo"
      />
    )
  }

  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.id) {
    redirect('/login?callbackUrl=/verificar-whatsapp')
  }

  const perfil = await prisma.profile.findUnique({
    where: { userId: sesion.user.id },
    select: {
      whatsappE164: true,
      whatsappVerifiedAt: true,
      user: { select: { emailVerified: true } },
      subscription: { select: { status: true, pendingCouponCode: true } },
    },
  })

  if (!perfil) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
        <p className="error">No encontramos tu perfil. Escribinos y lo revisamos.</p>
      </div>
    )
  }

  if (perfil.whatsappVerifiedAt) {
    const puedeSolicitarCodigo = puedeSolicitarCodigoPromocional({
      emailVerificado: perfil.user.emailVerified !== null,
      whatsappVerificado: true,
      promoReservada: perfil.subscription?.pendingCouponCode != null,
      suscripcionActiva: perfil.subscription?.status === 'ACTIVE',
    })

    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
        <p className="text-sm font-bold uppercase tracking-widest text-ink">
          Verificación de WhatsApp
        </p>

        <span
          aria-hidden="true"
          className="mt-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5EC] text-[#157347]"
        >
          <CheckCircle2 className="h-8 w-8" />
        </span>

        <h1 className="mt-2 text-title font-extrabold text-ink">WhatsApp verificado</h1>
        <p className="mt-4 text-lg leading-relaxed">
          Tu número quedó confirmado. Los clientes ya pueden escribirte por ahí.
        </p>

        <div className="mt-8">
          <ButtonLink
            href={puedeSolicitarCodigo ? '/solicitar-codigo-promocional' : '/panel'}
            variante="primary"
            className="inline-flex items-center"
          >
            {puedeSolicitarCodigo ? 'Solicitar código promocional' : 'Ir a mi panel'}
          </ButtonLink>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
      <p className="text-sm font-bold uppercase tracking-widest text-ink">
        Verificación de WhatsApp
      </p>
      <h1 className="mt-2 text-title font-extrabold text-ink">Verificá tu WhatsApp</h1>
      <p className="mt-4 text-lg leading-relaxed">
        Confirmá que el número que cargaste es tuyo. Te mandamos un enlace por WhatsApp:
        abrilo desde el chat y quedás verificado.
      </p>

      <div className="mt-8">
        <VerificarWhatsApp numeroActual={decryptField(perfil.whatsappE164) ?? ''} />
      </div>
    </div>
  )
}
