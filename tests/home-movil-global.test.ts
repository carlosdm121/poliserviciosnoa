import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { CabeceraMovilGlobal } from '@/components/layout/CabeceraMovilGlobal'
import { rutaSinNavegadorMovil } from '@/lib/rutas-publicas'

const estado = vi.hoisted(() => ({ ruta: '/buscar' }))

vi.mock('next/navigation', () => ({
  usePathname: () => estado.ruta,
  useRouter: () => ({ back: () => undefined }),
}))

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) =>
    createElement('img', { src, alt, 'data-next-image': 'true' }),
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string
    children: ReactNode
    [key: string]: unknown
  }) => createElement('a', { href, ...props }, children),
}))

vi.mock('@/components/home/mobile/CampanaNotificaciones', () => ({
  CampanaNotificaciones: () => createElement('button', { 'data-testid': 'campana' }, 'Campana'),
}))

describe('rutas sin navegador móvil global', () => {
  it('excluye panel, admin y flujos de ingreso', () => {
    expect(rutaSinNavegadorMovil('/panel/perfil')).toBe(true)
    expect(rutaSinNavegadorMovil('/admin/finanzas')).toBe(true)
    expect(rutaSinNavegadorMovil('/login')).toBe(true)
    expect(rutaSinNavegadorMovil('/registro')).toBe(true)
    expect(rutaSinNavegadorMovil('/buscar')).toBe(false)
    expect(rutaSinNavegadorMovil('/')).toBe(false)
    expect(rutaSinNavegadorMovil('/tucuman')).toBe(false)
    expect(rutaSinNavegadorMovil(null)).toBe(false)
  })
})

describe('CabeceraMovilGlobal', () => {
  it('en una subpágina pública muestra atrás, logo, buscador y ubicación', () => {
    estado.ruta = '/buscar'
    const html = renderToStaticMarkup(createElement(CabeceraMovilGlobal))

    expect(html).toContain('aria-label="Volver"')
    expect(html).toContain('Buscar servicios')
    expect(html).toContain('action="/buscar"')
    expect(html).toContain('Elegir provincia')
    expect(html).toContain('md:hidden')
  })

  it('en la home no se muestra (la home usa su cabecera propia)', () => {
    estado.ruta = '/'
    expect(renderToStaticMarkup(createElement(CabeceraMovilGlobal))).toBe('')
  })

  it('en rutas excluidas no se muestra', () => {
    estado.ruta = '/panel/perfil'
    expect(renderToStaticMarkup(createElement(CabeceraMovilGlobal))).toBe('')
  })
})
