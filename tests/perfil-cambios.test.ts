// tests/perfil-cambios.test.ts
import { describe, expect, it } from 'vitest'

import { perfilSchema, type PerfilInput } from '@/schemas/perfil'
import { resumirCambiosPerfil, type EditarPerfil } from '@/services/perfil'

const DESCRIPCION =
  'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.'
const DESCRIPCION_NUEVA =
  'Ofrezco servicios de plomería y gasista con diez años de experiencia en la zona.'

const UBICACION = {
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: false,
  otherProvinces: [],
  cityIds: [],
} satisfies PerfilInput['ubicacion']

const CATALOGO = {
  primaryCategoryId: 'r1',
  secondaryCategoryId: '',
  subcategoryIds: [],
  licenseNumber: '',
} satisfies PerfilInput['catalogo']

function conUbicacion(cambios: Partial<PerfilInput['ubicacion']> = {}): PerfilInput['ubicacion'] {
  return { ...UBICACION, ...cambios }
}

function conCatalogo(cambios: Partial<PerfilInput['catalogo']> = {}): PerfilInput['catalogo'] {
  return { ...CATALOGO, ...cambios }
}

const ANTES: EditarPerfil = {
  id: 'p1',
  type: 'PERSON',
  name: 'Carlos Ramírez',
  avatarUrl: null,
  description: DESCRIPCION,
  company: {
    companyName: '',
    tradeName: '',
    cuit: '',
    teamSize: null,
    yearFounded: null,
    website: '',
  },
  facebookUrl: '',
  instagramUrl: '',
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: false,
  otherProvinces: [],
  cityIds: [],
  primaryCategoryId: 'r1',
  secondaryCategoryId: '',
  subcategoryIds: [],
  licenseNumber: '',
}

const BASE = {
  type: 'PERSON',
  name: 'Carlos Ramírez',
  description: DESCRIPCION,
  company: {},
  ubicacion: UBICACION,
  catalogo: CATALOGO,
} satisfies PerfilInput

function cambios(entrada: Record<string, unknown>, antes: EditarPerfil = ANTES): string[] {
  return resumirCambiosPerfil(antes, perfilSchema.parse({ ...BASE, ...entrada }))
}

describe('resumirCambiosPerfil', () => {
  it('devuelve [] cuando no cambió ningún grupo', () => {
    expect(cambios({})).toEqual([])
  })

  it('detecta cada grupo por separado', () => {
    expect(cambios({ description: DESCRIPCION_NUEVA })).toEqual(['descripción'])
    expect(
      cambios({
        type: 'COMPANY',
        company: { companyName: 'Servicios Norte SRL', cuit: '30123456781' },
      }),
    ).toEqual(['datos de empresa'])
    expect(cambios({ facebookUrl: 'https://facebook.com/ana' })).toEqual(['redes'])
    expect(cambios({ ubicacion: conUbicacion({ province: 'SALTA' }) })).toEqual(['ubicación'])
    expect(cambios({ ubicacion: conUbicacion({ coversWholeProvince: true }) })).toEqual([
      'cobertura',
    ])
    expect(cambios({ catalogo: conCatalogo({ secondaryCategoryId: 'r2' }) })).toEqual(['rubros'])
    expect(cambios({ catalogo: conCatalogo({ subcategoryIds: ['s1'] }) })).toEqual([
      'subcategorías',
    ])
    expect(cambios({ catalogo: conCatalogo({ licenseNumber: 'MAT-9' }) })).toEqual(['matrícula'])
  })

  it('devuelve las etiquetas en orden fijo cuando cambian todos los grupos', () => {
    const resultado = cambios({
      type: 'COMPANY',
      name: 'Carlos Ramírez Servicios',
      description: DESCRIPCION_NUEVA,
      company: {
        companyName: 'Servicios Norte SRL',
        tradeName: 'Norte',
        cuit: '30123456781',
        teamSize: 'T6_20',
        yearFounded: 2010,
        website: 'https://norte.com.ar',
      },
      facebookUrl: 'https://facebook.com/ana',
      ubicacion: conUbicacion({
        baseCityId: 'c2',
        coversWholeProvince: true,
        otherProvinces: ['SALTA'],
        cityIds: ['c3'],
      }),
      catalogo: conCatalogo({
        primaryCategoryId: 'r2',
        secondaryCategoryId: 'r3',
        subcategoryIds: ['s1'],
        licenseNumber: 'MAT-9',
      }),
    })

    expect(resultado).toEqual([
      'descripción',
      'datos de empresa',
      'redes',
      'ubicación',
      'cobertura',
      'rubros',
      'subcategorías',
      'matrícula',
    ])
  })

  it('no incluye nombre ni tipo como etiquetas', () => {
    const resultado = cambios({
      type: 'COMPANY',
      name: 'Carlos Ramírez Servicios',
      company: { companyName: 'Servicios Norte SRL', cuit: '30123456781' },
    })

    expect(resultado).toEqual(['datos de empresa'])
    expect(resultado).not.toContain('nombre')
    expect(resultado).not.toContain('tipo')
  })

  it('reporta datos de empresa cuando una empresa pasa a persona', () => {
    const antesEmpresa: EditarPerfil = {
      ...ANTES,
      type: 'COMPANY',
      company: {
        companyName: 'Servicios Norte SRL',
        tradeName: 'Norte',
        cuit: '30123456781',
        teamSize: 'T6_20',
        yearFounded: 2010,
        website: 'https://norte.com.ar',
      },
    }

    const resultado = cambios(
      {
        type: 'PERSON',
        company: { companyName: '', tradeName: '', cuit: '', website: '' },
      },
      antesEmpresa,
    )

    expect(resultado).toEqual(['datos de empresa'])
  })

  it('ignora restos viejos de empresa en un perfil de persona', () => {
    const antesConRestos: EditarPerfil = {
      ...ANTES,
      type: 'PERSON',
      company: {
        companyName: 'Restos SRL',
        tradeName: 'Restos',
        cuit: '30123456781',
        teamSize: 'T6_20',
        yearFounded: 2010,
        website: 'https://restos.com.ar',
      },
    }

    const resultado = cambios(
      { type: 'PERSON', company: { companyName: 'Otros restos' } },
      antesConRestos,
    )

    expect(resultado).toEqual([])
  })

  it('compara subcategorías como conjuntos, con trim y sin vacíos', () => {
    const antes: EditarPerfil = { ...ANTES, subcategoryIds: ['s2', 's1'] }

    expect(cambios({ catalogo: conCatalogo({ subcategoryIds: [' s1 ', 's2', ' '] }) }, antes)).toEqual(
      [],
    )
    expect(cambios({ catalogo: conCatalogo({ subcategoryIds: ['s1'] }) }, antes)).toEqual([
      'subcategorías',
    ])
  })

  it('compara cobertura por bandera estricta y listas como conjuntos', () => {
    const antes: EditarPerfil = {
      ...ANTES,
      otherProvinces: ['SALTA', 'JUJUY'],
      cityIds: ['c3', 'c2'],
    }
    const mismaCobertura = conUbicacion({
      otherProvinces: ['JUJUY', 'SALTA'],
      cityIds: ['c2', 'c3'],
    })

    expect(cambios({ ubicacion: mismaCobertura }, antes)).toEqual([])
    expect(cambios({ ubicacion: { ...mismaCobertura, coversWholeProvince: true } }, antes)).toEqual([
      'cobertura',
    ])
  })

  it('compara rubros por posición: intercambiarlos es un cambio', () => {
    const antes: EditarPerfil = { ...ANTES, secondaryCategoryId: 'r2' }
    const invertidos = conCatalogo({
      primaryCategoryId: 'r2',
      secondaryCategoryId: 'r1',
    })

    expect(cambios({ catalogo: invertidos }, antes)).toEqual(['rubros'])
  })

  it('trata null, undefined, vacíos y espacios como equivalentes', () => {
    const antes: EditarPerfil = {
      ...ANTES,
      description: `${DESCRIPCION}   `,
      facebookUrl: ' https://facebook.com/ana ',
      licenseNumber: '',
    }
    const resultado = cambios(
      {
        description: DESCRIPCION,
        facebookUrl: ' https://facebook.com/ana ',
        catalogo: conCatalogo({ licenseNumber: '   ' }),
      },
      antes,
    )

    expect(resultado).toEqual([])
  })

  it('equipara campos opcionales ausentes con null y vacío en empresa', () => {
    const antesEmpresa: EditarPerfil = {
      ...ANTES,
      type: 'COMPANY',
      company: {
        companyName: 'Servicios Norte SRL',
        tradeName: '',
        cuit: '30123456781',
        teamSize: null,
        yearFounded: null,
        website: '',
      },
    }
    const despues = perfilSchema.parse({
      ...BASE,
      type: 'COMPANY',
      company: { companyName: 'Servicios Norte SRL', cuit: '30123456781' },
    })

    expect(resumirCambiosPerfil(antesEmpresa, despues)).toEqual([])
  })

  it('solo devuelve etiquetas, nunca valores', () => {
    const resultado = cambios({
      catalogo: conCatalogo({ licenseNumber: 'MAT-SECRETA-999' }),
    })

    expect(resultado).toEqual(['matrícula'])
    expect(resultado.join(' ')).not.toContain('MAT-SECRETA-999')
  })
})
