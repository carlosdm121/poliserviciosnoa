import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ButtonLink } from '@/components/ui/Button'
import {
  verificarPorEnlace,
  type EstadoVerificacionEnlace,
} from '@/services/verificacion-whatsapp'

export const metadata: Metadata = {
  title: 'Verificar WhatsApp',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

type EstadoPagina = EstadoVerificacionEnlace | 'INCOMPLETO' | 'OK'

const MENSAJES: Record<Exclude<EstadoPagina, 'VERIFICADO' | 'YA_VERIFICADO'>, { titulo: string; texto: string }> = {
  OK: {
    titulo: 'WhatsApp verificado',
    texto: 'Tu número quedó confirmado. Ya podés volver a tu panel.',
  },
  VENCIDO: {
    titulo: 'El enlace venció',
    texto: 'Los enlaces duran unos minutos, igual que el código. Pedí uno nuevo desde tu panel.',
  },
  INVALIDO: {
    titulo: 'El enlace no es válido',
    texto: 'Puede que hayas pedido un enlace nuevo o que el link esté incompleto. Pedí uno nuevo desde tu panel.',
  },
  INCOMPLETO: {
    titulo: 'El enlace está incompleto',
    texto: 'Abrilo desde el mensaje de WhatsApp, o pedí uno nuevo desde tu panel.',
  },
}

function uno(valor: string | string[] | undefined): string {
  return typeof valor === 'string' ? valor : ''
}

export default async function PaginaVerificarWhatsApp({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const token = uno(sp.token)
  const estadoParam = uno(sp.estado)

  // Tras verificar se redirige sin el token: el secreto no queda en el
  // historial del navegador ni en capturas de pantalla compartidas.
  if (estadoParam === 'ok') {
    const mensaje = MENSAJES.OK

    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
        <p className="text-sm font-bold uppercase tracking-widest text-ink">
          Verificación de WhatsApp
        </p>
        <h1 className="mt-2 text-title font-extrabold text-ink">{mensaje.titulo}</h1>
        <p className="mt-4 text-lg leading-relaxed">{mensaje.texto}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/panel/whatsapp" variante="primary" className="inline-flex items-center">
            Ir a mi panel
          </ButtonLink>
          <ButtonLink href="/soporte" variante="secondary" className="inline-flex items-center">
            Necesito ayuda
          </ButtonLink>
        </div>
      </div>
    )
  }

  const estado: EstadoPagina = token ? await verificarPorEnlace(token) : 'INCOMPLETO'

  if (estado === 'VERIFICADO' || estado === 'YA_VERIFICADO') {
    redirect('/verificar-whatsapp?estado=ok')
  }

  const mensaje = MENSAJES[estado]

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-20">
      <p className="text-sm font-bold uppercase tracking-widest text-ink">
        Verificación de WhatsApp
      </p>

      <h1 className="mt-2 text-title font-extrabold text-ink">{mensaje.titulo}</h1>
      <p className="mt-4 text-lg leading-relaxed">{mensaje.texto}</p>

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/panel/whatsapp" variante="primary" className="inline-flex items-center">
          Pedir un enlace nuevo
        </ButtonLink>

        <ButtonLink href="/soporte" variante="secondary" className="inline-flex items-center">
          Necesito ayuda
        </ButtonLink>
      </div>
    </div>
  )
}
