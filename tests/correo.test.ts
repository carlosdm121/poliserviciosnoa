import { describe, expect, it } from 'vitest'

import { aperturaCorreo, urlAbrirCorreo } from '@/lib/correo'

const ANDROID =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
const ESCRITORIO =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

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

describe('aperturaCorreo', () => {
  it('en Android intenta la app de Gmail con el webmail como respaldo', () => {
    const apertura = aperturaCorreo('ana@gmail.com', ANDROID)

    expect(apertura.intentaApp).toBe(true)
    expect(apertura.href).toContain('package=com.google.android.gm')
    expect(apertura.href).toContain('S.browser_fallback_url=https%3A%2F%2Fmail.google.com%2F')
    expect(apertura.respaldo).toBe('https://mail.google.com/')
  })

  it('en iPhone usa el esquema de la app y deja el webmail de respaldo', () => {
    const apertura = aperturaCorreo('ana@gmail.com', IPHONE)

    expect(apertura).toMatchObject({ href: 'googlegmail://', intentaApp: true })
    expect(apertura.respaldo).toBe('https://mail.google.com/')
  })

  it('en iPhone reconoce Outlook, Yahoo y iCloud', () => {
    expect(aperturaCorreo('ana@hotmail.com', IPHONE).href).toBe('ms-outlook://')
    expect(aperturaCorreo('ana@yahoo.com', IPHONE).href).toBe('ymail://')
    expect(aperturaCorreo('ana@icloud.com', IPHONE).href).toBe('message://')
  })

  it('en escritorio va directo al webmail', () => {
    expect(aperturaCorreo('ana@gmail.com', ESCRITORIO)).toEqual({
      href: 'https://mail.google.com/',
      intentaApp: false,
      respaldo: 'https://mail.google.com/',
    })
  })

  it('con un dominio desconocido no inventa un intent', () => {
    expect(aperturaCorreo('ana@empresa.com.ar', ANDROID)).toEqual({
      href: 'mailto:',
      intentaApp: false,
      respaldo: 'mailto:',
    })
  })
})
