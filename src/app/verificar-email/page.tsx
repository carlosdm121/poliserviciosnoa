import type { Metadata } from 'next'
import Link from 'next/link'
import { getServerSession } from 'next-auth'
import { CheckCircle2 } from 'lucide-react'

import { ButtonLink } from '@/components/ui/Button'
import { authOptions } from '@/lib/auth'
import { urlAbrirCorreo } from '@/lib/correo'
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

type EstadoPagina = EstadoVerificacion | 'PENDIENTE'

const MENSAJES: Record<EstadoPagina, { titulo: string; texto: string }> = {
  PENDIENTE: {
    titulo: 'Verificá tu email',
    texto:
      'Te mandamos un enlace al correo con el que te registraste. Abrilo y tocá "Verificar email": es el primer paso, y el panel se abre recién cuando estén los tres.',
  },
  VERIFICADO: {
    titulo: 'Email verificado',
    texto: 'Tu email quedó confirmado. Ahora verificá tu WhatsApp: sin eso no podemos contactarte.',
  },
  YA_VERIFICADO: {
    titulo: 'Tu email ya estaba verificado',
    texto: 'Seguí con la verificación de WhatsApp.',
  },
  VENCIDO: {
    titulo: 'El enlace venció',
    texto: 'Los enlaces duran 24 horas. Pedí uno nuevo y revisá tu correo.',
  },
  INVALIDO: {
    titulo: 'El enlace no es válido',
    texto: 'Puede que hayas pedido un enlace nuevo o que el link esté incompleto. Pedí uno nuevo.',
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
  const sesion = await getServerSession(authOptions)

  const resultado = token
    ? await verificarEmailConToken(token)
    : { estado: 'PENDIENTE' as const, email: sesion?.user?.email ?? '' }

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

      {verificado && (
        <span
          aria-hidden="true"
          className="mt-6 inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#E8F5EC] text-[#157347]"
        >
          <CheckCircle2 className="h-8 w-8" />
        </span>
      )}

      <h1 className="mt-2 text-title font-extrabold text-ink">{mensaje.titulo}</h1>
      <p className="mt-4 text-lg leading-relaxed">{mensaje.texto}</p>

      {/* Un solo botón por paso: el flujo pide una acción a la vez. */}
      <div className="mt-8">
        {verificado && (
          <ButtonLink href="/verificar-whatsapp" variante="primary" className="inline-flex items-center">
            Verificar WhatsApp
          </ButtonLink>
        )}

        {estado === 'PENDIENTE' &&
          (sesion?.user?.email ? (
            <a
              href={urlAbrirCorreo(sesion.user.email)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primario inline-flex items-center"
            >
              Abrir mi correo
            </a>
          ) : (
            <ButtonLink href="/reenviar-verificacion" variante="primary" className="inline-flex items-center">
              Pedir un enlace
            </ButtonLink>
          ))}

        {(estado === 'VENCIDO' || estado === 'INVALIDO') && (
          <ButtonLink href="/reenviar-verificacion" variante="primary" className="inline-flex items-center">
            Pedir un enlace nuevo
          </ButtonLink>
        )}
      </div>

      {estado === 'PENDIENTE' && sesion?.user?.email && (
        <p className="mt-6 text-sm text-muted">
          ¿No te llegó?{' '}
          <Link href="/reenviar-verificacion" className="font-bold underline">
            Reenviar el mail
          </Link>
        </p>
      )}
    </div>
  )
}
