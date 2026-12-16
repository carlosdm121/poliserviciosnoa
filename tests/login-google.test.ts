import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  searchParams: new URLSearchParams(),
}))

vi.mock('next-auth/react', () => ({ signIn: vi.fn(), getSession: vi.fn() }))
vi.mock('next/navigation', () => ({ useSearchParams: () => mocks.searchParams }))
vi.mock('next/link', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) =>
    createElement('a', { href, className }, children),
}))

import { FormularioLogin, mensajeErrorOAuth } from '@/components/auth/FormularioLogin'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.searchParams = new URLSearchParams()
})

describe('mensajeErrorOAuth', () => {
  it('explica el rechazo por email sin verificar', () => {
    expect(mensajeErrorOAuth('AccessDenied')).toContain('verificá tu email')
  })

  it('explica la cuenta ya vinculada a otro email', () => {
    expect(mensajeErrorOAuth('OAuthAccountNotLinked')).toContain('otra cuenta')
  })

  it('usa un mensaje genérico para el resto y null sin error', () => {
    expect(mensajeErrorOAuth('Callback')).toBe('No pudimos entrar con Google. Probá de nuevo.')
    expect(mensajeErrorOAuth(null)).toBeNull()
  })
})

describe('FormularioLogin con Google', () => {
  it('muestra el botón si Google está configurado', () => {
    const html = renderToStaticMarkup(createElement(FormularioLogin, { googleHabilitado: true }))

    expect(html).toContain('Continuar con Google')
  })

  it('oculta el botón si Google no está configurado', () => {
    const html = renderToStaticMarkup(createElement(FormularioLogin))

    expect(html).not.toContain('Continuar con Google')
  })

  it('muestra el mensaje cuando vuelve un error de Google', () => {
    mocks.searchParams = new URLSearchParams('error=AccessDenied')
    const html = renderToStaticMarkup(createElement(FormularioLogin, { googleHabilitado: true }))

    expect(html).toContain('No pudimos vincular tu cuenta de Google')
  })
})
