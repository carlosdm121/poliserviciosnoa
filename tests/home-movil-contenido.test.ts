import { Province, ProfileType } from '@prisma/client'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { CarruselNovedades } from '@/components/home/mobile/CarruselNovedades'
import { HomeMovil, type GrupoMovil } from '@/components/home/mobile/HomeMovil'
import { ICONOS_RUBRO, iconoRubro } from '@/components/home/mobile/iconos'
import type { PerfilResultadoBusqueda } from '@/server/search'
import type { PerfilDestacado } from '@/services/destacados'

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

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}))

vi.mock('@/components/auth/ModalPublicarOficio', () => ({
  BotonPublicarServicio: ({
    children,
    className,
  }: {
    children: ReactNode
    className?: string
  }) =>
    createElement(
      'button',
      { type: 'button', 'data-testid': 'boton-publicar', className },
      children,
    ),
}))

vi.mock('@/components/home/mobile/CabeceraMovil', () => ({
  CabeceraMovil: () => createElement('header', { 'data-testid': 'cabecera' }, 'Cabecera'),
}))

vi.mock('@/components/home/mobile/BarraInferiorMovil', () => ({
  BarraInferiorMovil: () =>
    createElement('nav', { 'data-testid': 'barra-inferior' }, 'Barra inferior'),
}))

vi.mock('@/components/home/mobile/TarjetaProfesionalMovil', () => ({
  TarjetaProfesionalMovil: ({
    perfil,
  }: {
    perfil: { slug: string; nombre: string; destacado: boolean }
  }) =>
    createElement(
      'article',
      {
        'data-testid': 'tarjeta-perfil',
        'data-slug': perfil.slug,
        'data-destacado': String(perfil.destacado),
      },
      perfil.nombre,
    ),
}))

const GRUPOS: GrupoMovil[] = [
  {
    id: 'g1',
    name: 'Hogar y construcción',
    slug: 'hogar-y-construccion',
    icon: 'House',
    categories: [
      { id: 'c1', name: 'Plomeria', slug: 'plomeria', icon: 'Wrench' },
      { id: 'c2', name: 'Electricidad', slug: 'electricidad', icon: 'Zap' },
      { id: 'c3', name: 'Gas matriculado', slug: 'gas-matriculado', icon: 'Flame' },
      { id: 'c4', name: 'Cerrajería', slug: 'cerrajeria', icon: 'KeyRound' },
      { id: 'c5', name: 'Aire acondicionado y refrigeración', slug: 'aire-acondicionado', icon: 'AirVent' },
      { id: 'c6', name: 'Pintura', slug: 'pintura', icon: 'Paintbrush' },
    ],
  },
  {
    id: 'g2',
    name: 'Cuidado del hogar',
    slug: 'cuidado-del-hogar',
    icon: 'Sprout',
    categories: [
      { id: 'c7', name: 'Limpieza', slug: 'limpieza', icon: 'Sparkles' },
      { id: 'c8', name: 'Control de plagas', slug: 'control-plagas', icon: 'Bug' },
    ],
  },
]

function destacado(id: string): PerfilDestacado {
  return {
    id,
    slug: `destacado-${id}`,
    name: `Destacado ${id}`,
    tradeName: null,
    logoUrl: null,
    shortBio: null,
    image: null,
    baseCity: { name: 'San Miguel de Tucumán', province: 'Tucumán' },
    primaryCategory: 'Electricista',
    destacadoHasta: new Date('2027-01-01T00:00:00Z'),
  }
}

function perfil(id: string, heartsCount = 5): PerfilResultadoBusqueda {
  return {
    id,
    slug: `perfil-${id}`,
    type: ProfileType.PERSON,
    name: `Persona ${id}`,
    tradeName: null,
    logoUrl: null,
    avatarUrl: null,
    teamSize: null,
    shortBio: null,
    licenseNumber: null,
    companyVerified: false,
    whatsappVerified: false,
    heartsCount,
    image: null,
    primaryCategory: 'Plomería',
    secondaryCategory: null,
    baseCity: 'Yerba Buena',
    province: Province.TUCUMAN,
    coverage: [],
    coversWholeProvince: false,
    puntajeBayesiano: 0,
    cantidadResenas: 0,
    promedioResenas: 0,
  }
}

describe('CarruselNovedades', () => {
  it('muestra tarjetas informativas reales con scroll horizontal contenido', () => {
    const html = renderToStaticMarkup(createElement(CarruselNovedades))

    expect(html).toContain('role="region"')
    expect(html).toContain('aria-label="Novedades"')
    expect(html).toContain('overflow-x-auto')
    expect(html).toContain('href="/publica-tu-servicio"')
    expect(html).toContain('href="#asistente-ia"')
    expect(html).toContain('href="#titulo-como-funciona"')
    expect(html).toContain('href="#titulo-rubros"')
    expect(html).toContain('Asistente IA')
    expect(html).toContain('Cómo funciona')
    expect(html).toContain('Explorar rubros')
    expect(html).not.toContain('$')
    expect(html).not.toContain('OFF')
  })
})

describe('iconos de rubros', () => {
  it('resuelve los nombres del catálogo y cae en Sparkles si no existe', () => {
    expect(iconoRubro('Wrench')).toBe(ICONOS_RUBRO.Wrench)
    expect(iconoRubro('PlantaInventada')).toBe(ICONOS_RUBRO.Sparkles)
  })
})

describe('HomeMovil', () => {
  it('ordena Destacados antes que Los mejor valorados, sin repetir y con tope de 12', () => {
    const html = renderToStaticMarkup(
      createElement(HomeMovil, {
        grupos: GRUPOS,
        destacados: Array.from({ length: 8 }, (_, i) => destacado(`d${i + 1}`)),
        perfiles: [
          perfil('d1'),
          perfil('sin-corazones', 0),
          ...Array.from({ length: 10 }, (_, i) => perfil(`n${i + 1}`, 10 - i)),
        ],
        googleHabilitado: true,
      }),
    )

    expect(html).toContain('data-home-movil="true"')
    expect(html).toContain('md:hidden')
    expect(html).toContain('data-testid="cabecera"')
    expect(html).toContain('data-testid="barra-inferior"')
    expect(html).not.toContain('<h1')

    expect(html).toContain('aria-label="Accesos rápidos"')
    expect(html).toContain('href="/buscar?rubro=plomeria"')
    expect(html).toContain('href="/buscar?rubro=limpieza"')
    expect(html).toContain('Publicá tu servicio')
    expect(html).toContain('Gratis, sin comisiones')
    expect(html).toContain('data-testid="boton-publicar"')

    const indiceDestacados = html.indexOf('Destacados en tu zona')
    const indiceMejorValorados = html.indexOf('Los mejor valorados')
    expect(indiceDestacados).toBeGreaterThan(-1)
    expect(indiceMejorValorados).toBeGreaterThan(indiceDestacados)

    const tarjetas = html.match(/data-testid="tarjeta-perfil"/g) ?? []
    expect(tarjetas).toHaveLength(12)

    const slugs = [...html.matchAll(/data-testid="tarjeta-perfil" data-slug="([^"]+)"/g)].map(
      (match) => match[1],
    )
    expect(slugs).toHaveLength(12)
    expect(new Set(slugs).size).toBe(12)
    expect(slugs.filter((slug) => slug === 'destacado-d1')).toHaveLength(1)
    expect(slugs).not.toContain('perfil-sin-corazones')
    expect(slugs.slice(0, 8)).toEqual(
      Array.from({ length: 8 }, (_, i) => `destacado-d${i + 1}`),
    )
    expect(slugs.slice(8)).toEqual(['perfil-n1', 'perfil-n2', 'perfil-n3', 'perfil-n4'])
  })

  it('muestra Urgencias con Próximamente y solo rubros reales de urgencia', () => {
    const html = renderToStaticMarkup(
      createElement(HomeMovil, {
        grupos: GRUPOS,
        destacados: [],
        perfiles: [],
        googleHabilitado: false,
      }),
    )

    const inicio = html.indexOf('aria-label="Urgencias 24 hs"')
    expect(inicio).toBeGreaterThan(-1)
    const fin = html.indexOf('</aside>', inicio)
    const bloqueUrgencias = html.slice(inicio, fin)

    expect(bloqueUrgencias).toContain('Urgencias 24 hs')
    expect(bloqueUrgencias).toContain('Próximamente')
    expect(bloqueUrgencias).toContain('href="/buscar?rubro=plomeria"')
    expect(bloqueUrgencias).toContain('href="/buscar?rubro=electricidad"')
    expect(bloqueUrgencias).toContain('href="/buscar?rubro=gas-matriculado"')
    expect(bloqueUrgencias).not.toContain('href="/buscar?rubro=cerrajeria"')
    expect((bloqueUrgencias.match(/href="\/buscar\?rubro=/g) ?? []).length).toBe(3)
  })

  it('completa con tarjetas CTA reales cuando hay cantidad impar o no hay profesionales', () => {
    const impar = renderToStaticMarkup(
      createElement(HomeMovil, {
        grupos: GRUPOS,
        destacados: [destacado('d1')],
        perfiles: [perfil('n1')],
        googleHabilitado: false,
      }),
    )

    expect(impar).toContain('Conocé el plan Destacado')
    expect(impar).toContain('Ver todos los profesionales')

    const vacio = renderToStaticMarkup(
      createElement(HomeMovil, {
        grupos: GRUPOS,
        destacados: [],
        perfiles: [],
        googleHabilitado: false,
      }),
    )

    expect(vacio).not.toContain('data-testid="tarjeta-perfil"')
    expect(vacio).toContain('Conocé el plan Destacado')
    expect(vacio).toContain('Explorá todos los profesionales')
  })
})
