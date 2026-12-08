'use client'

import { useState } from 'react'
import Link from 'next/link'

import { clasesBoton } from '@/components/ui/Button'
import { enlaceSolicitarCodigoPromocional } from '@/lib/constantes'

/**
 * Paso de solicitud del código promocional.
 *
 * Un botón a la vez: primero se pide el código por WhatsApp y, cuando vuelve,
 * la pantalla pasa a ofrecer la carga en Suscripción. El estado vive en el
 * cliente porque el pedido ocurre en WhatsApp, fuera del sitio.
 */
export function PedirCodigoPromocional(): React.ReactElement {
  const [pedido, setPedido] = useState(false)

  if (pedido) {
    return (
      <>
        <p className="mt-6 max-w-prose leading-relaxed">
          Te responden en ese mismo chat con el código. Cuando lo tengas, cargalo en
          Suscripción para activar tus meses gratis.
        </p>
        <Link
          href="/panel/suscripcion"
          className={clasesBoton('primary', 'mt-6 inline-flex items-center')}
        >
          Cargar mi código
        </Link>
      </>
    )
  }

  return (
    <a
      href={enlaceSolicitarCodigoPromocional()}
      target="_blank"
      rel="noreferrer noopener"
      onClick={() => setPedido(true)}
      className={clasesBoton('whatsapp', 'mt-8 inline-flex items-center')}
    >
      Solicitar código promocional
    </a>
  )
}
