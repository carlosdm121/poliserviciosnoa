import { describe, expect, it } from 'vitest'

import { rutaPorRol } from '@/lib/constantes'

/**
 * Destino tras ingresar, según el rol.
 *
 * `/panel` es solo para profesionales: si un CLIENT o un ADMIN caen ahí,
 * ven una pantalla que no es la suya. El helper es la única definición de
 * este mapeo y la usan el login, el header y el rebote de `/login`.
 */
describe('rutaPorRol', () => {
  it('manda a ADMIN y MODERADOR a /admin', () => {
    expect(rutaPorRol('ADMIN')).toBe('/admin')
    expect(rutaPorRol('MODERADOR')).toBe('/admin')
  })

  it('manda a CLIENT a /mis-contactos', () => {
    expect(rutaPorRol('CLIENT')).toBe('/mis-contactos')
  })

  it('manda a PROFESSIONAL a /panel', () => {
    expect(rutaPorRol('PROFESSIONAL')).toBe('/panel')
  })

  it('sin rol cae en /panel (default del alta profesional)', () => {
    expect(rutaPorRol(null)).toBe('/panel')
    expect(rutaPorRol(undefined)).toBe('/panel')
    expect(rutaPorRol('')).toBe('/panel')
  })
})
