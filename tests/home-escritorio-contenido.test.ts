import { Province, ProfileType } from '@prisma/client'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { HomeDesktop } from '@/components/home/desktop/HomeDesktop'
import type { GrupoMovil } from '@/components/home/mobile/HomeMovil'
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
  BotonPublicarServicio: ({ children, className }: { children: ReactNode; className?: string }) =>
    createElement('button', { type: 'button', 'data-testid': 'boton-publicar', className }, children),
}))

vi.mock('@/components/busqueda/AsistenteIA', () => ({
  AsistenteIA: () => createElement('div', { 'data-testid': 'asistente' }, 'Asistente IA'),
}))

vi.mock('@/components/busqueda/BloqueAnuncio', () => ({
  BloqueAnuncio: () => null,
}))

vi.mock('@/components/votos/BotonCorazon', () => ({
  BotonCorazon: () => createElement('button', { 'data-testid': 'corazon' }, '♡'),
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
      { id: 'c5', name: 'Aire acondicionado', slug: 'aire-acondicionado', icon: 'AirVent' },
      { id: 'c6', name: 'Pintura', slug: 'pintura', icon: 'Paintbrush' },
      { id: 'c7', name: 'Carpintería', slug: 'carpinteria', icon: 'Hammer' },
      { id: 'c8', name: 'Albañilería', slug: 'albanileria', icon: 'BrickWall' },
      { id: 'c9', name: 'Jardinería', slug: 'jardineria', icon: 'Sprout' },
      { id: 'c10', name: 'Mudanzas', slug: 'mudanzas', icon: 'Truck' },
      { id: 'c11', name: 'Fletes', slug: 'fletes', icon: 'Truck' },
      { id: 'c12', name: 'Limpieza', slug: 'limpieza', icon: 'Sparkles' },
      { id: 'c13', name: 'Peluquería', slug: 'peluqueria', icon: 'Scissors' },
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
    baseCity: { name: 'San Miguel de Tucumán', province: 'TUCUMAN' },
    primaryCategory: 'Electricidad',
    destacadoHasta: new Date('2999-01-01'),
  }
}

function perfil(id: string, categoria: string): PerfilResultadoBusqueda {
  return {
    id,
    slug: `perfil-${id}`,
    type: ProfileType.PERSON,
    name: `Profesional ${id}`,
    tradeName: null,
    logoUrl: null,
    avatarUrl: null,
    teamSize: null,
    shortBio: null,
    licenseNumber: null,
    companyVerified: false,
    whatsappVerified: false,
    heartsCount: 3,
    image: null,
    primaryCategory: categoria,
    secondaryCategory: null,
    baseCity: 'San Miguel de Tucumán',
    province: Province.TUCUMAN,
    coverage: [],
    coversWholeProvince: false,
    puntajeBayesiano: 0,
    cantidadResenas: 0,
    promedioResenas: 0,
  }
}

function renderizar(): string {
  return renderToStaticMarkup(
    createElement(HomeDesktop, {
      grupos: GRUPOS,
      destacados: [destacado('1'), destacado('2')],
      perfiles: [perfil('1', 'Plomeria'), perfil('2', 'Electricidad')],
      indicadores: { totalProfesionales: 14, rubrosConPerfiles: 10, provinciasConPerfiles: 3 },
      googleHabilitado: false,
    }),
  )
}

describe('home de escritorio (≥1024px)', () => {
  it('muestra banner con H1, accesos circulares y urgencias con marcador', () => {
    const html = renderizar()
    expect(html).toContain('El profesional')
    expect(html).toContain('sr-only')
    expect(html).toContain('/trabajo1.webp')
    expect(html).toContain('/trabajo4.webp')
    expect(html).toContain('/hero.webp')
    expect(html).toContain('href="/buscar?rubro=plomeria"')
    expect(html).toContain('Urgencias 24 hs')
    expect(html).toContain('Próximamente')
  })

  it('muestra beneficios reales, promociones sin inventar y el precio del plan', () => {
    const html = renderizar()
    expect(html).toContain('Beneficios de publicar con nosotros')
    expect(html).toContain('Sin comisiones por trabajo ni por contacto')
    expect(html).toContain('Plan Destacado')
    expect(html).toContain('15.000')
    expect(html).toContain('data-testid="boton-publicar"')
    expect(html).not.toContain('Socios fundadores')
  })

  it('muestra categorías en grilla con Mostrar todas', () => {
    const html = renderizar()
    expect(html).toContain('id="titulo-rubros"')
    expect(html).toContain('Mostrar todas')
    expect(html).toContain('aria-expanded="false"')
  })

  it('muestra destacados con WhatsApp y badge azul, nunca amarillo', () => {
    const html = renderizar()
    expect(html).toContain('Destacado 1')
    expect(html).toContain('href="/api/contacto/destacado-1"')
    expect(html).toContain('Escribir por WhatsApp')
    expect(html).toContain('bg-noa-brand')
    expect(html).not.toContain('yellow')
  })

  it('conserva asistente IA, indicadores y cómo funciona', () => {
    const html = renderizar()
    expect(html).toContain('id="asistente-ia-desktop"')
    expect(html).toContain('data-testid="asistente"')
    expect(html).toContain('14')
    expect(html).toContain('profesionales')
    expect(html).toContain('id="titulo-como-funciona"')
    expect(html).toContain('Escribile por WhatsApp')
  })

  it('las secciones personales no se renderizan en servidor (sin storage)', () => {
    const html = renderizar()
    expect(html).not.toContain('Tu favorito')
    expect(html).not.toContain('Inspirado en lo último que viste')
  })
})
