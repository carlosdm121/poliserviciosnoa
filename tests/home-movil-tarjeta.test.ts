import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { TarjetaProfesionalMovil } from '@/components/home/mobile/TarjetaProfesionalMovil'
import type { TarjetaProfesionalMovilData } from '@/components/home/mobile/seleccion'

vi.mock('next/image', () => ({
  default: ({ src, alt, sizes }: { src: string; alt: string; sizes?: string }) =>
    createElement('img', { src, alt, sizes, 'data-next-image': 'true' }),
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    className,
    children,
  }: {
    href: string
    className?: string
    children: ReactNode
  }) => createElement('a', { href, className }, children),
}))

function datos(overrides: Partial<TarjetaProfesionalMovilData> = {}): TarjetaProfesionalMovilData {
  return {
    id: 'perfil-ana',
    slug: 'ana-gomez',
    nombre: 'Ana Gómez',
    oficio: 'Electricista',
    imagenUrl: 'https://example.com/ana.jpg',
    inicial: 'A',
    ubicacion: 'San Miguel de Tucumán, Tucumán',
    destacado: true,
    corazones: 0,
    ...overrides,
  }
}

function render(perfil: TarjetaProfesionalMovilData): string {
  return renderToStaticMarkup(createElement(TarjetaProfesionalMovil, { perfil }))
}

describe('TarjetaProfesionalMovil', () => {
  it('muestra un destacado con foto, oficio, ubicación y contacto por WhatsApp', () => {
    const html = render(datos())

    expect(html).toContain('Ana Gómez')
    expect(html).toContain('Electricista')
    expect(html).toContain('San Miguel de Tucumán, Tucumán')
    expect(html).toContain('Destacado')
    expect(html).toContain('href="/ana-gomez"')
    expect(html).toContain('href="/api/contacto/ana-gomez"')
    expect(html).toContain('target="_blank"')
    expect(html).toContain('rel="noopener noreferrer"')
    expect(html).toContain('aria-label="Contactar a Ana Gómez por WhatsApp"')
    expect(html).toContain('alt="Foto de Ana Gómez"')
    expect(html).toContain('data-next-image="true"')
    expect(html).toContain('sizes="(max-width: 767px) 45vw, 0px"')
    expect(html).toContain('break-inside-avoid')
    expect(html).toContain('line-clamp-2')
    expect(html).toContain('min-w-0')
    expect(html).not.toContain('corazones')
  })

  it('muestra inicial si no hay imagen, sin badge de destacado y con corazones reales', () => {
    const html = render(
      datos({
        nombre: 'Marta Fernández de la Cruz',
        imagenUrl: null,
        inicial: 'M',
        ubicacion: null,
        destacado: false,
        corazones: 7,
      }),
    )

    expect(html).not.toContain('data-next-image="true"')
    expect(html).not.toContain('>Destacado<')
    expect(html).toContain('>M<')
    expect(html).toContain('aria-label="7 corazones"')
    expect(html).toContain('Marta Fernández de la Cruz')
    expect(html).not.toContain('San Miguel de Tucumán')
  })
})
