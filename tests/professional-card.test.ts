import { Province, ProfileType, TeamSize } from '@prisma/client'
import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import {
  ProfessionalCard,
  type ProfessionalCardData,
} from '@/components/profesionales/ProfessionalCard'
import { ProfessionalCardSkeleton } from '@/components/profesionales/ProfessionalCardSkeleton'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) =>
    createElement('img', { src, alt, 'data-next-image': 'true' }),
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

vi.mock('@/components/votos/BotonCorazon', () => ({
  BotonCorazon: (props: {
    profileId: string
    corazones: number
    votado: boolean
    puedeVotar: boolean
    motivo: string | null
  }) =>
    createElement(
      'button',
      {
        'data-testid': 'corazon',
        'data-profile-id': props.profileId,
        'data-votado': String(props.votado),
        'data-puede-votar': String(props.puedeVotar),
        'data-motivo': props.motivo ?? '',
      },
      `${props.votado ? '♥' : '♡'} ${props.corazones}`,
    ),
}))

function persona(overrides: Partial<ProfessionalCardData> = {}): ProfessionalCardData {
  return {
    id: 'perfil-ana',
    slug: 'ana-perez',
    type: ProfileType.PERSON,
    name: 'Ana Pérez',
    tradeName: null,
    logoUrl: null,
    avatarUrl: null,
    teamSize: null,
    shortBio: 'Instalaciones eléctricas y reparaciones en el día.',
    licenseNumber: null,
    companyVerified: false,
    whatsappVerified: true,
    heartsCount: 24,
    image: {
      url: 'https://res.cloudinary.com/demo/image/upload/ana.jpg',
      width: 1200,
      height: 900,
    },
    primaryCategory: 'Electricista',
    secondaryCategory: null,
    baseCity: 'San Miguel de Tucumán',
    province: Province.TUCUMAN,
    coverage: [],
    coversWholeProvince: false,
    ...overrides,
  }
}

function empresa(overrides: Partial<ProfessionalCardData> = {}): ProfessionalCardData {
  return persona({
    id: 'perfil-clima',
    slug: 'clima-norte',
    type: ProfileType.COMPANY,
    name: 'Clima Norte',
    tradeName: 'Clima Norte',
    logoUrl: 'https://res.cloudinary.com/demo/image/upload/logo.png',
    teamSize: TeamSize.T6_20,
    licenseNumber: 'MAT-123',
    companyVerified: true,
    heartsCount: 8,
    primaryCategory: 'Refrigeración',
    secondaryCategory: 'Electricista',
    coverage: [],
    ...overrides,
  })
}

function render(profile: ProfessionalCardData, logueado = true): string {
  return renderToStaticMarkup(createElement(ProfessionalCard, { profile, logueado }))
}

describe('ProfessionalCard', () => {
  it('muestra una persona con cobertura y sin matrícula', () => {
    const html = render(
      persona({
        coverage: ['Yerba Buena', 'Tafí Viejo', 'Banda del Río Salí', 'Monteros'],
      }),
    )

    expect(html).toContain('Ana Pérez')
    expect(html).toContain('Electricista')
    expect(html).toContain('San Miguel de Tucumán')
    expect(html).toContain('Tucumán')
    expect(html).toContain('Atiende en: Yerba Buena, Tafí Viejo (+2)')
    expect(html).toContain('aria-label="WhatsApp verificado"')
    expect(html).not.toContain('Comprobamos que este número de WhatsApp existe.')
    expect(html).not.toContain('Comprobamos los datos de esta empresa.')
    expect(html).not.toContain('El profesional informó su matrícula.')
    expect(html).not.toContain('Identidad verificada')
    expect(html).toContain('line-clamp-2')
    expect(html).toContain('data-next-image="true"')
    expect(html).toContain('alt="Foto de Ana Pérez"')
    expect(html).toContain('♡ 24')
    expect(html).toContain('href="/api/contacto/ana-perez"')
    expect(html).toContain('href="/ana-perez"')
  })

  it('no afirma "WhatsApp verificado" de un perfil que no lo verificó', () => {
    const html = render(persona({ whatsappVerified: false }))

    expect(html).not.toContain('aria-label="WhatsApp verificado"')
    expect(html).not.toContain('Comprobamos que este número de WhatsApp existe.')
    expect(html).toContain('Ana Pérez')
  })

  it('muestra una empresa verificada, con matrícula y sin cobertura', () => {
    const html = render(empresa())

    expect(html).toContain('Clima Norte')
    expect(html).toContain('6 a 20 personas')
    expect(html).toContain('Refrigeración')
    expect(html).toContain('Electricista')
    expect(html).toContain('Comprobamos los datos de esta empresa.')
    expect(html).toContain('El profesional informó su matrícula.')
    expect(html).toContain('aria-label="WhatsApp verificado"')
    expect(html).not.toContain('Atiende en:')
    expect(html).not.toContain('Identidad verificada')
    expect(html).toContain('alt="Foto de perfil de Clima Norte"')
  })

  it('muestra el avatar dedicado cuando el perfil tiene uno', () => {
    const html = render(
      persona({
        avatarUrl: 'https://res.cloudinary.com/demo/image/upload/avatar-ana.jpg',
      }),
    )

    expect(html).toContain('alt="Foto de perfil de Ana Pérez"')
    expect(html).toContain('avatar-ana.jpg')
    expect(html).toContain('rounded-full')
    expect(html).toContain('aria-label="WhatsApp verificado"')
  })

  it('usa la inicial cuando no hay avatar ni logo', () => {
    const html = render(persona())

    expect(html).toContain('>A</span>')
  })

  it('no repite la inicial cuando no hay foto grande ni avatar', () => {
    const html = render(persona({ image: null, avatarUrl: null, logoUrl: null }))

    expect(html).toContain('font-display text-6xl')
    expect(html).not.toContain('h-[72px]')
  })

  it('no repite la ciudad base en la cobertura', () => {
    const html = render(
      persona({
        coverage: ['San Miguel de Tucumán', 'Yerba Buena'],
      }),
    )

    expect(html).toContain('Atiende en: Yerba Buena')
    expect(html).not.toContain('Atiende en: San Miguel de Tucumán')
  })

  it('invita al visitante anónimo a ingresar para dejar su opinión después de contratar', () => {
    const html = render(persona(), false)

    expect(html).toContain('¿Lo contrataste? Entrá y dejá tu opinión.')
    expect(html).toContain('data-puede-votar="false"')
    expect(html).toContain('data-motivo="SIN_SESION"')
  })

  it('no muestra la nota de ingreso si el visitante ya inició sesión', () => {
    const html = render(persona(), true)

    expect(html).not.toContain('¿Lo contrataste?')
  })

  // Rediseño: la nota de login va debajo de los botones (antes competía con
  // el botón de WhatsApp en el medio de las acciones) y la card se tiñe de
  // azul al hover.
  it('ordena la card: acciones primero y la nota de ingreso al final', () => {
    const html = render(persona(), false)

    const posicionWhatsapp = html.indexOf('href="/api/contacto/')
    const posicionVerPerfil = html.indexOf('href="/ana-perez"')
    const posicionNota = html.indexOf('¿Lo contrataste?')

    expect(posicionWhatsapp).toBeGreaterThan(-1)
    expect(posicionVerPerfil).toBeGreaterThan(posicionWhatsapp)
    expect(posicionNota).toBeGreaterThan(posicionVerPerfil)
    expect(html).toContain('hover:border-noa-blue')
  })
})

describe('ProfessionalCardSkeleton', () => {
  it('respeta la forma de la card y no se anuncia como contenido', () => {
    const html = renderToStaticMarkup(createElement(ProfessionalCardSkeleton))

    expect(html).toContain('data-testid="professional-card-skeleton"')
    expect(html).toContain('aria-hidden="true"')
    expect(html).toContain('aspect-[4/3]')
  })
})
