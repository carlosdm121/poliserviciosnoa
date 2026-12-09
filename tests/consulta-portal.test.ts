import { describe, expect, it } from 'vitest'

import {
  enlaceConsultaPortal,
  MENSAJE_CONSULTA_PORTAL,
  MENSAJE_CONTACTO,
  WHATSAPP_PORTAL_NUMERO,
} from '@/lib/constantes'

/**
 * Botón "Comunicate" del header.
 *
 * Dos mensajes distintos conviven acá y no se deben mezclar:
 * - `MENSAJE_CONSULTA_PORTAL`: consulta sobre la plataforma, abre el chat con
 *   el WhatsApp del portal (botón "Comunicate").
 * - `MENSAJE_CONTACTO`: contratación de un profesional, abre el chat con el
 *   profesional desde su card o perfil.
 *
 * Si el botón del header reusara el segundo, el visitante preguntaría por
 * contratar servicios a quien no los presta. Este test fija el mensaje del
 * portal y que el de contacto sigue siendo el de contratación.
 */
describe('enlaceConsultaPortal', () => {
  it('usa el mensaje de consulta sobre la plataforma, sin agregarle nada', () => {
    expect(MENSAJE_CONSULTA_PORTAL).toBe(
      'Hola, quiero ingresar a PoliserviciosNOA, necesito mas informacion de la pagina',
    )
  })

  it('apunta al WhatsApp del portal con el mensaje codificado', () => {
    expect(enlaceConsultaPortal()).toBe(
      'https://wa.me/5493813845345?text=' +
        encodeURIComponent(
          'Hola, quiero ingresar a PoliserviciosNOA, necesito mas informacion de la pagina',
        ),
    )
    expect(WHATSAPP_PORTAL_NUMERO).toBe('5493813845345')
  })

  it('el mensaje de contacto a profesionales sigue siendo el de contratación', () => {
    expect(MENSAJE_CONTACTO).toContain('contratar tus servicios')
    expect(MENSAJE_CONTACTO).not.toBe(MENSAJE_CONSULTA_PORTAL)
  })
})
