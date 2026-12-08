import { describe, expect, it } from 'vitest'

import {
  enlaceSolicitarCodigoPromocional,
  MENSAJE_SOLICITUD_CODIGO_PROMOCIONAL,
  puedeSolicitarCodigoPromocional,
  WHATSAPP_PROMO_NUMERO,
} from '@/lib/constantes'

/**
 * Tests del botón "Solicitar código promocional".
 *
 * Lo que se fija acá es el cierre del flujo de alta: después de verificar
 * email y WhatsApp, el profesional toca un botón y abre un chat directo con
 * el WhatsApp del portal, con el pedido ya escrito. Si el mensaje o el
 * número cambian sin que nadie se entere, el botón manda a otro lado o con
 * otro texto y el dueño nunca recibe el pedido.
 */
describe('enlaceSolicitarCodigoPromocional', () => {
  it('usa el mensaje exacto del pedido, sin agregarle nada', () => {
    expect(MENSAJE_SOLICITUD_CODIGO_PROMOCIONAL).toBe(
      'Hola me inscribi en PoliserviciosNOA, solicito me proporciones el Codigo Promocional',
    )
  })

  it('apunta al WhatsApp del portal con el mensaje codificado', () => {
    expect(WHATSAPP_PROMO_NUMERO).toBe('5493813845345')
    expect(enlaceSolicitarCodigoPromocional()).toBe(
      'https://wa.me/5493813845345?text=' +
        encodeURIComponent(
          'Hola me inscribi en PoliserviciosNOA, solicito me proporciones el Codigo Promocional',
        ),
    )
  })
})

describe('puedeSolicitarCodigoPromocional', () => {
  const elegible = {
    emailVerificado: true,
    whatsappVerificado: true,
    promoReservada: false,
    suscripcionActiva: false,
  }

  it('se muestra cuando email y WhatsApp están verificados, sin promo ni suscripción activa', () => {
    expect(puedeSolicitarCodigoPromocional(elegible)).toBe(true)
  })

  it('no se muestra si falta verificar el email', () => {
    expect(puedeSolicitarCodigoPromocional({ ...elegible, emailVerificado: false })).toBe(false)
  })

  it('no se muestra si falta verificar el WhatsApp', () => {
    expect(
      puedeSolicitarCodigoPromocional({ ...elegible, whatsappVerificado: false }),
    ).toBe(false)
  })

  it('no se muestra si ya hay una promo reservada', () => {
    expect(puedeSolicitarCodigoPromocional({ ...elegible, promoReservada: true })).toBe(false)
  })

  it('no se muestra si la suscripción ya está activa', () => {
    expect(
      puedeSolicitarCodigoPromocional({ ...elegible, suscripcionActiva: true }),
    ).toBe(false)
  })
})
