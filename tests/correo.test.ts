import { describe, expect, it } from 'vitest'

import { urlAbrirCorreo } from '@/lib/correo'

/**
 * Tests del botón "Abrir mi correo".
 *
 * Lo que importa acá es que un profesional con Gmail, Outlook, Yahoo o iCloud
 * termine en su bandeja sin tener que adivinar la dirección. Para dominios
 * que no conocemos, el fallback es `mailto:` (la app por defecto), nunca una
 * URL inventada.
 */
describe('urlAbrirCorreo', () => {
  it('manda Gmail y Googlemail al webmail de Google', () => {
    expect(urlAbrirCorreo('ana@gmail.com')).toBe('https://mail.google.com/')
    expect(urlAbrirCorreo('ana@googlemail.com')).toBe('https://mail.google.com/')
  })

  it('manda Outlook, Hotmail y Live al webmail de Microsoft', () => {
    expect(urlAbrirCorreo('ana@outlook.com')).toBe('https://outlook.live.com/mail/0/')
    expect(urlAbrirCorreo('ana@hotmail.com.ar')).toBe('https://outlook.live.com/mail/0/')
    expect(urlAbrirCorreo('ana@live.com.ar')).toBe('https://outlook.live.com/mail/0/')
  })

  it('manda Yahoo e iCloud a su webmail', () => {
    expect(urlAbrirCorreo('ana@yahoo.com.ar')).toBe('https://mail.yahoo.com/')
    expect(urlAbrirCorreo('ana@icloud.com')).toBe('https://www.icloud.com/mail/')
  })

  it('normaliza mayúsculas y espacios del email', () => {
    expect(urlAbrirCorreo('  Ana@Gmail.COM ')).toBe('https://mail.google.com/')
  })

  it('cae a mailto: con dominios desconocidos o sin email', () => {
    expect(urlAbrirCorreo('ana@empresa.com.ar')).toBe('mailto:')
    expect(urlAbrirCorreo('')).toBe('mailto:')
    expect(urlAbrirCorreo('sin-arroba')).toBe('mailto:')
  })
})
