import type { Metadata } from 'next'
import Link from 'next/link'

import { ButtonLink } from '@/components/ui/Button'
import {
  verificarEmailConToken,
  type EstadoVerificacion,
} from '@/lib/verificacion-email'

import { activarPromocionPorEmail } from '@/services/suscripcion'

export const metadata: Metadata = {
  title: 'Verificar email',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

type EstadoPagina = EstadoVerificacion | 'INCOMPLETO'

const MENSAJES: Record<EstadoPagina, { titulo: string; texto: string }> = {
  VERIFICADO: {
    titulo: 'Email verificado',
    texto: 'Tu email quedó confirmado. El siguiente paso es verificar tu WhatsApp: sin eso no podés pedir tu código promocional ni pagar la suscripción.',
  },
  YA_VERIFICADO: {
    titulo: 'Tu email ya estaba verificado',
    texto: 'No hace falta hacer nada más. Podés volver a tu panel.',
  },
  VENCIDO: {
    titulo: 'El enlace venció',
    texto: 'Los enlaces duran 24 horas. Pedí uno nuevo y revisá tu correo.',
  },
  INVALIDO: {
    titulo: 'El enlace no es válido',
    texto: 'Puede que hayas pedido un enlace nuevo o que el link esté incompleto. Pedí uno nuevo.',
  },
  INCOMPLETO: {
    titulo: 'El enlace está incompleto',
    texto: 'Abrilo desde el botón del email, o pedí uno nuevo.',
  },
}

function uno(valor: string | string[] | undefined): string {
  return typeof valor === 'string' ? valor : ''
}

export default async function PaginaVerificarEmail({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const token = uno(sp.token)

  const resultado = await verificarEmailConToken(token)
  const { estado, email } = resultado

  if (estado === 'VERIFICADO' || estado === 'YA_VERIFICADO') {
    await activarPromocionPorEmail(email)
  }

  const mensaje = MENSAJES[estado]
  const verificado = estado === 'VERIFICADO' || estado === 'YA_VERIFICADO'

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
      <p className="text-sm font-bold uppercase tracking-widest text-ink">
        Verificación de email
      </p>

      <h1 className="mt-2 text-title font-extrabold text-ink">{mensaje.titulo}</h1>
      <p className="mt-4 text-lg leading-relaxed">{mensaje.texto}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        {verificado ? (
          <>
            <ButtonLink
              href="/panel/whatsapp"
              variante="primary"
              className="inline-flex items-center"
            >
              Verificar WhatsApp
            </ButtonLink>
            <ButtonLink href="/panel" variante="secondary" className="inline-flex items-center">
              Ir a mi panel
            </ButtonLink>
          </>
        ) : (
          <ButtonLink
            href="/reenviar-verificacion"
            variante="primary"
            className="inline-flex items-center"
          >
            Pedir un enlace nuevo
          </ButtonLink>
        )}

        <ButtonLink
          href="/soporte"
          variante="secondary"
          className="inline-flex items-center"
        >
          Necesito ayuda
        </ButtonLink>
      </div>
    </div>
  )
}