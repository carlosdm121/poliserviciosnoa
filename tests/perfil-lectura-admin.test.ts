// tests/perfil-lectura-admin.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ findUnique: vi.fn() }))

vi.mock('@/lib/prisma', () => ({
  prisma: { profile: { findUnique: mocks.findUnique } },
}))

import { obtenerPerfilParaEditar, obtenerPerfilParaEditarPorId } from '@/services/perfil'

const FILA = {
  id: 'p1',
  type: 'COMPANY',
  name: 'Servicios Norte',
  avatarUrl: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/avatar.jpg',
  description: 'Empresa de instalaciones eléctricas y mantenimiento en Tucumán.',
  companyName: 'Servicios Norte SRL',
  tradeName: 'Norte',
  cuit: '30123456781',
  teamSize: 'T6_20',
  yearFounded: 2010,
  website: 'https://norte.com.ar',
  facebookUrl: 'https://facebook.com/serviciosnorte',
  instagramUrl: null,
  licenseNumber: 'MAT-123',
  baseCityId: 'c1',
  baseCity: { province: 'TUCUMAN' },
  coversWholeProvince: true,
  coversOtherProvinces: ['SALTA'],
  categories: [
    { categoryId: 'r2', isPrimary: false },
    { categoryId: 'r1', isPrimary: true },
  ],
  subcategories: [{ subcategoryId: 's1' }],
  coverage: [{ cityId: 'c3' }],
}

const SELECT_ESPERADO = {
  id: true,
  type: true,
  name: true,
  avatarUrl: true,
  description: true,
  companyName: true,
  tradeName: true,
  cuit: true,
  teamSize: true,
  yearFounded: true,
  website: true,
  facebookUrl: true,
  instagramUrl: true,
  licenseNumber: true,
  baseCityId: true,
  baseCity: { select: { province: true } },
  coversWholeProvince: true,
  coversOtherProvinces: true,
  categories: { select: { categoryId: true, isPrimary: true } },
  subcategories: { select: { subcategoryId: true } },
  coverage: { select: { cityId: true } },
}

const ESPERADO = {
  id: 'p1',
  type: 'COMPANY',
  name: 'Servicios Norte',
  avatarUrl: FILA.avatarUrl,
  description: FILA.description,
  company: {
    companyName: FILA.companyName,
    tradeName: FILA.tradeName,
    cuit: FILA.cuit,
    teamSize: FILA.teamSize,
    yearFounded: FILA.yearFounded,
    website: FILA.website,
  },
  facebookUrl: FILA.facebookUrl,
  instagramUrl: '',
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: true,
  otherProvinces: ['SALTA'],
  cityIds: ['c3'],
  primaryCategoryId: 'r1',
  secondaryCategoryId: 'r2',
  subcategoryIds: ['s1'],
  licenseNumber: 'MAT-123',
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('lectura del perfil para editar', () => {
  it('busca por id y mapea todos los campos del formulario', async () => {
    mocks.findUnique.mockResolvedValue(FILA)

    const perfil = await obtenerPerfilParaEditarPorId('p1')

    expect(perfil).toEqual(ESPERADO)
    expect(mocks.findUnique).toHaveBeenCalledWith({ where: { id: 'p1' }, select: SELECT_ESPERADO })
  })

  it('mantiene la búsqueda por userId para el flujo del profesional', async () => {
    mocks.findUnique.mockResolvedValue(FILA)

    const perfil = await obtenerPerfilParaEditar('u1')

    expect(perfil).toEqual(ESPERADO)
    expect(mocks.findUnique).toHaveBeenCalledWith({
      where: { userId: 'u1' },
      select: SELECT_ESPERADO,
    })
  })

  it('devuelve null si no existe el perfil', async () => {
    mocks.findUnique.mockResolvedValue(null)

    await expect(obtenerPerfilParaEditarPorId('no-existe')).resolves.toBeNull()
  })

  it('normaliza nulos y listas vacías igual que el formulario', async () => {
    mocks.findUnique.mockResolvedValue({
      ...FILA,
      type: 'PERSON',
      avatarUrl: null,
      description: null,
      companyName: null,
      tradeName: null,
      cuit: null,
      teamSize: null,
      yearFounded: null,
      website: null,
      facebookUrl: null,
      instagramUrl: null,
      licenseNumber: null,
      baseCityId: null,
      baseCity: null,
      coversWholeProvince: false,
      coversOtherProvinces: [],
      categories: [],
      subcategories: [],
      coverage: [],
    })

    const perfil = await obtenerPerfilParaEditarPorId('p1')

    expect(perfil).toMatchObject({
      description: '',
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
      province: null,
      baseCityId: null,
      otherProvinces: [],
      cityIds: [],
      primaryCategoryId: '',
      secondaryCategoryId: '',
      subcategoryIds: [],
      licenseNumber: '',
    })
  })
})
