import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { CabeceraMovil } from '@/components/home/mobile/CabeceraMovil'

vi.mock('next/image', () => ({
  default: ({ src, alt, className }: { src: string; alt: string; className?: string }) =>
    createElement('img', { src, alt, className, 'data-next-image': 'true' }),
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

vi.mock('@/components/home/mobile/UbicacionMovil', () => ({
  UbicacionMovil: () => createElement('div', { 'data-testid': 'ubicacion' }, 'Ubicación'),
}))

const CATEGORIAS = [
  { id: 'cat-1', name: 'Plomería', slug: 'plomeria' },
  { id: 'cat-2', name: 'Electricidad', slug: 'electricidad' },
] as const

describe('CabeceraMovil', () => {
  it('muestra logo circular, buscador GET, campana, ubicación y categorías reales', () => {
    const html = renderToStaticMarkup(createElement(CabeceraMovil, { categorias: CATEGORIAS }))

    expect(html).toContain('aria-label="Ir al inicio de PoliserviciosNOA"')
    expect(html).toContain('src="/logo-escudo-noa.webp"')
    expect(html).toContain('rounded-full')
    expect(html).toContain('action="/buscar"')
    expect(html).toContain('method="get"')
    expect(html).toContain('name="q"')
    expect(html).toContain('placeholder="Buscar servicios"')
    expect(html).toContain('aria-label="Buscar servicios"')
    expect(html).toContain('data-testid="campana"')
    expect(html).toContain('data-testid="ubicacion"')

    expect(html).toContain('href="/"')
    expect(html).toContain('Todo')
    expect(html).toContain('underline')
    expect(html).toContain('href="/buscar?rubro=plomeria"')
    expect(html).toContain('href="/buscar?rubro=electricidad"')
    expect(html).toContain('Plomería')
    expect(html).toContain('Electricidad')
    expect(html).toContain('overflow-x-auto')
  })
})
