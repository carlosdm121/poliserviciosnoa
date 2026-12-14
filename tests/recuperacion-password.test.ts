import { describe, expect, it } from 'vitest'

import {
  enlaceRecuperacionPassword,
  MENSAJE_RECUPERACION_PASSWORD,
  WHATSAPP_PORTAL_NUMERO,
} from '@/lib/constantes'

/**
 * El camino de recuperación es manual: la persona escribe por WhatsApp y el
 * administrador le asigna una clave nueva. El enlace tiene que abrir ese chat
 * con el número correcto y el mensaje ya escrito.
 */
describe('recuperación de contraseña por WhatsApp', () => {
  it('apunta al WhatsApp del portal y pide el email de la cuenta', () => {
    expect(WHATSAPP_PORTAL_NUMERO).toBe('5493812137880')
    expect(MENSAJE_RECUPERACION_PASSWORD).toContain('olvidé mi contraseña')
    expect(MENSAJE_RECUPERACION_PASSWORD).toContain('email')
    expect(enlaceRecuperacionPassword()).toBe(
      `https://wa.me/5493812137880?text=${encodeURIComponent(MENSAJE_RECUPERACION_PASSWORD)}`,
    )
  })
})
