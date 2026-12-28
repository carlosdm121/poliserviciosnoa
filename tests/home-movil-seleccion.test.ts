import { Province, ProfileType } from '@prisma/client'
import { describe, expect, it } from 'vitest'

import {
  MAX_PROFESIONALES_MOVIL,
  normalizarDestacado,
  normalizarPerfil,
  seleccionarProfesionalesMovil,
} from '@/components/home/mobile/seleccion'
import type { PerfilDestacado } from '@/services/destacados'
import type { PerfilResultadoBusqueda } from '@/server/search'

function destacado(id: string, overrides: Partial<PerfilDestacado> = {}): PerfilDestacado {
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
    ...overrides,
  }
}

function perfil(
  id: string,
  overrides: Partial<PerfilResultadoBusqueda> = {},
): PerfilResultadoBusqueda {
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
    heartsCount: 5,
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
    ...overrides,
  }
}

describe('seleccionarProfesionalesMovil', () => {
  it('limita los destacados al máximo permitido', () => {
    const resultado = seleccionarProfesionalesMovil(
      Array.from({ length: 15 }, (_, i) => ({ id: `d${i}` })),
      [],
    )

    expect(resultado.destacados).toHaveLength(MAX_PROFESIONALES_MOVIL)
    expect(resultado.noDestacados).toHaveLength(0)
  })

  it('completa hasta 12 en total con no destacados en su orden original', () => {
    const resultado = seleccionarProfesionalesMovil(
      [{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }],
      Array.from({ length: 15 }, (_, i) => ({ id: `n${i}`, heartsCount: 10 - i })),
    )

    expect(resultado.destacados.map((p) => p.id)).toEqual(['d1', 'd2', 'd3'])
    expect(resultado.noDestacados.map((p) => p.id)).toEqual([
      'n0',
      'n1',
      'n2',
      'n3',
      'n4',
      'n5',
      'n6',
      'n7',
      'n8',
    ])
    expect(resultado.destacados.length + resultado.noDestacados.length).toBe(12)
  })

  it('no repite un perfil que ya está en destacados', () => {
    const resultado = seleccionarProfesionalesMovil(
      [{ id: 'repetido' }],
      [
        { id: 'repetido', heartsCount: 99 },
        { id: 'nuevo', heartsCount: 4 },
      ],
    )

    expect(resultado.noDestacados.map((p) => p.id)).toEqual(['nuevo'])
  })

  it('descarta perfiles sin corazones del pool de mejor valorados', () => {
    const resultado = seleccionarProfesionalesMovil(
      [],
      [
        { id: 'sin-corazones', heartsCount: 0 },
        { id: 'con-corazones', heartsCount: 1 },
      ],
    )

    expect(resultado.noDestacados.map((p) => p.id)).toEqual(['con-corazones'])
  })

  it('devuelve solo los perfiles reales disponibles si el pool es corto', () => {
    const resultado = seleccionarProfesionalesMovil(
      [{ id: 'd1' }],
      [{ id: 'n1', heartsCount: 2 }],
    )

    expect(resultado.destacados.map((p) => p.id)).toEqual(['d1'])
    expect(resultado.noDestacados.map((p) => p.id)).toEqual(['n1'])
  })

  it('con máximo 0 no devuelve perfiles', () => {
    const resultado = seleccionarProfesionalesMovil(
      [{ id: 'd1' }],
      [{ id: 'n1', heartsCount: 2 }],
      0,
    )

    expect(resultado).toEqual({ destacados: [], noDestacados: [] })
  })
})

describe('normalizar perfiles para la tarjeta móvil', () => {
  it('normaliza un destacado con imagen y ubicación', () => {
    const datos = normalizarDestacado(
      destacado('d1', {
        name: 'Ana Gómez',
        image: { url: 'https://example.com/ana.jpg', width: 1200, height: 900 },
      }),
    )

    expect(datos).toEqual({
      id: 'd1',
      slug: 'destacado-d1',
      nombre: 'Ana Gómez',
      oficio: 'Electricista',
      imagenUrl: 'https://example.com/ana.jpg',
      inicial: 'A',
      ubicacion: 'San Miguel de Tucumán, Tucumán',
      destacado: true,
      corazones: 0,
    })
  })

  it('usa tradeName en empresas y name en personas', () => {
    const empresa = normalizarPerfil(
      perfil('e1', {
        type: ProfileType.COMPANY,
        name: 'Razón Social SA',
        tradeName: 'Clima Norte',
        logoUrl: 'https://example.com/logo.png',
        primaryCategory: 'Refrigeración',
      }),
    )
    const persona = normalizarPerfil(
      perfil('p1', {
        name: 'Luis Pérez',
        tradeName: 'LP Servicios',
        avatarUrl: 'https://example.com/luis.jpg',
        heartsCount: 7,
      }),
    )

    expect(empresa.nombre).toBe('Clima Norte')
    expect(empresa.imagenUrl).toBe('https://example.com/logo.png')
    expect(empresa.oficio).toBe('Refrigeración')
    expect(empresa.ubicacion).toBe('Yerba Buena, Tucumán')
    expect(empresa.inicial).toBe('C')
    expect(empresa.destacado).toBe(false)
    expect(persona.nombre).toBe('Luis Pérez')
    expect(persona.imagenUrl).toBe('https://example.com/luis.jpg')
    expect(persona.corazones).toBe(7)
  })

  it('usa marcadores claros cuando faltan oficio, ubicación o imagen', () => {
    const datos = normalizarPerfil(
      perfil('p2', {
        name: '  marta  ',
        primaryCategory: '',
        baseCity: null,
        province: null,
        logoUrl: null,
        avatarUrl: null,
        image: null,
      }),
    )

    expect(datos.nombre).toBe('marta')
    expect(datos.oficio).toBe('Profesional')
    expect(datos.ubicacion).toBeNull()
    expect(datos.imagenUrl).toBeNull()
    expect(datos.inicial).toBe('M')
  })
})
