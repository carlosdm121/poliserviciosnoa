import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PerfilInput } from '@/schemas/perfil'

const mocks = vi.hoisted(() => ({
  txQueryRaw: vi.fn(),
  txCityFindUnique: vi.fn(),
  txCityCount: vi.fn(),
  txCategoryFindMany: vi.fn(),
  txSubcategoryCount: vi.fn(),
  txProfileFindUnique: vi.fn(),
  txProfileFindFirst: vi.fn(),
  txProfileUpdate: vi.fn(),
  txProfileCategoryDeleteMany: vi.fn(),
  txProfileCategoryCreateMany: vi.fn(),
  txProfileSubcategoryDeleteMany: vi.fn(),
  txProfileSubcategoryCreateMany: vi.fn(),
  txProfileCoverageDeleteMany: vi.fn(),
  txProfileCoverageCreateMany: vi.fn(),
  topProfileFindUnique: vi.fn(),
  transaction: vi.fn(),
  registrarAuditoria: vi.fn(),
  registrarRiesgo: vi.fn(),
  sincronizarPublicacion: vi.fn(),
  estaBloqueado: vi.fn(),
  hashValor: vi.fn(),
  loggerError: vi.fn(),
  loggerInfo: vi.fn(),
}))

vi.mock('@/lib/prisma', () => {
  const tx = {
    $queryRaw: mocks.txQueryRaw,
    city: { findUnique: mocks.txCityFindUnique, count: mocks.txCityCount },
    category: { findMany: mocks.txCategoryFindMany },
    subcategory: { count: mocks.txSubcategoryCount },
    profile: {
      findUnique: mocks.txProfileFindUnique,
      findFirst: mocks.txProfileFindFirst,
      update: mocks.txProfileUpdate,
    },
    profileCategory: {
      deleteMany: mocks.txProfileCategoryDeleteMany,
      createMany: mocks.txProfileCategoryCreateMany,
    },
    profileSubcategory: {
      deleteMany: mocks.txProfileSubcategoryDeleteMany,
      createMany: mocks.txProfileSubcategoryCreateMany,
    },
    profileCoverage: {
      deleteMany: mocks.txProfileCoverageDeleteMany,
      createMany: mocks.txProfileCoverageCreateMany,
    },
    auditLog: { create: vi.fn() },
  }

  const prisma = {
    profile: { findUnique: mocks.topProfileFindUnique },
    $transaction: mocks.transaction,
  }

  mocks.transaction.mockImplementation(
    async (fn: (cliente: typeof tx) => Promise<unknown>) => fn(tx),
  )

  return { prisma }
})

vi.mock('@/lib/hash', () => ({ hashValor: mocks.hashValor }))
vi.mock('@/lib/db/encrypt', () => ({
  encryptField: vi.fn((valor: string) => valor),
  decryptField: vi.fn((valor: string) => valor),
}))
vi.mock('@/lib/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: mocks.loggerInfo,
    warn: vi.fn(),
    error: mocks.loggerError,
  },
}))
vi.mock('@/services/auditoria', () => ({ registrarAuditoria: mocks.registrarAuditoria }))
vi.mock('@/services/riesgo', () => ({ registrarRiesgo: mocks.registrarRiesgo }))
vi.mock('@/services/publicacion', () => ({
  sincronizarPublicacion: mocks.sincronizarPublicacion,
}))
vi.mock('@/services/bloqueo', () => ({ estaBloqueado: mocks.estaBloqueado }))

import { guardarPerfil } from '@/services/perfil'

const ACTOR = { id: 'admin-1', email: 'admin@test.com' }
const DESCRIPCION =
  'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.'
const DESCRIPCION_NUEVA =
  'Ofrezco servicios de plomería y gasista con diez años de experiencia en la zona.'

const ENTRADA: PerfilInput = {
  type: 'PERSON',
  name: 'Carlos Ramírez',
  description: DESCRIPCION,
  company: {},
  ubicacion: {
    province: 'TUCUMAN',
    baseCityId: 'c1',
    coversWholeProvince: false,
    otherProvinces: [],
    cityIds: [],
  },
  catalogo: {
    primaryCategoryId: 'r1',
    secondaryCategoryId: '',
    subcategoryIds: [],
    licenseNumber: '',
  },
}

const FILA_ANTES = {
  id: 'p1',
  type: 'PERSON',
  name: 'Carlos Ramírez',
  avatarUrl: null,
  description: DESCRIPCION,
  companyName: null,
  tradeName: null,
  cuit: null,
  teamSize: null,
  yearFounded: null,
  website: null,
  licenseNumber: null,
  baseCityId: 'c1',
  baseCity: { province: 'TUCUMAN' },
  coversWholeProvince: false,
  coversOtherProvinces: [],
  facebookUrl: null,
  instagramUrl: null,
  categories: [{ categoryId: 'r1', isPrimary: true }],
  subcategories: [],
  coverage: [],
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.sincronizarPublicacion.mockResolvedValue({ ok: true, data: true })
  mocks.estaBloqueado.mockResolvedValue(false)
  mocks.hashValor.mockImplementation((valor: string) => `hash-${valor}`)
  mocks.txQueryRaw.mockResolvedValue([])
  mocks.txCityFindUnique.mockResolvedValue({ id: 'c1', province: 'TUCUMAN', isActive: true })
  mocks.txCityCount.mockResolvedValue(0)
  mocks.txCategoryFindMany.mockResolvedValue([
    { id: 'r1', requiresLicense: false, licenseLabel: null },
  ])
  mocks.txSubcategoryCount.mockResolvedValue(0)
  mocks.txProfileFindFirst.mockResolvedValue(null)
  mocks.txProfileUpdate.mockResolvedValue({})
  mocks.txProfileCategoryDeleteMany.mockResolvedValue({ count: 0 })
  mocks.txProfileCategoryCreateMany.mockResolvedValue({ count: 1 })
  mocks.txProfileSubcategoryDeleteMany.mockResolvedValue({ count: 0 })
  mocks.txProfileSubcategoryCreateMany.mockResolvedValue({ count: 0 })
  mocks.txProfileCoverageDeleteMany.mockResolvedValue({ count: 0 })
  mocks.txProfileCoverageCreateMany.mockResolvedValue({ count: 0 })
  mocks.txProfileFindUnique.mockImplementation(
    ({ select }: { select: Record<string, unknown> }) => {
      if ('baseCity' in select) return Promise.resolve(FILA_ANTES)
      if ('whatsappE164' in select) return Promise.resolve({ whatsappE164: null })
      if ('licenseNumber' in select) return Promise.resolve({ licenseNumber: null })
      return Promise.resolve(null)
    },
  )
  mocks.topProfileFindUnique.mockResolvedValue({
    cuit: null,
    createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    user: { signupIpHash: 'hash-viejo' },
  })
  mocks.registrarAuditoria.mockResolvedValue(undefined)
  mocks.registrarRiesgo.mockResolvedValue(undefined)
})

describe('guardarPerfil con opciones de administración', () => {
  it('con admin audita dentro de la transacción, sin riesgo y con publicación', async () => {
    const entrada: PerfilInput = {
      ...ENTRADA,
      description: DESCRIPCION_NUEVA,
      catalogo: { ...ENTRADA.catalogo, licenseNumber: 'MAT-9' },
    }

    const resultado = await guardarPerfil('p1', entrada, { admin: ACTOR })

    expect(resultado).toEqual({ ok: true, data: null })
    expect(mocks.registrarAuditoria).toHaveBeenCalledTimes(1)

    const [auditoria, cliente] = mocks.registrarAuditoria.mock.calls[0]!
    expect(auditoria).toEqual({
      actor: ACTOR,
      accion: 'perfil.editado_admin',
      entidad: 'Profile',
      entidadId: 'p1',
      antes: { nombre: 'Carlos Ramírez', tipo: 'PERSON' },
      despues: {
        nombre: 'Carlos Ramírez',
        tipo: 'PERSON',
        campos: ['descripción', 'matrícula'],
      },
    })
    expect(cliente).toMatchObject({
      $queryRaw: expect.any(Function),
      auditLog: { create: expect.any(Function) },
    })
    expect(mocks.sincronizarPublicacion).toHaveBeenCalledWith('p1')
    expect(mocks.registrarRiesgo).not.toHaveBeenCalled()
  })

  it('renombrar no toca el slug y audita campos vacíos', async () => {
    const resultado = await guardarPerfil(
      'p1',
      { ...ENTRADA, name: 'Carlos Ramírez Servicios' },
      { admin: ACTOR },
    )

    expect(resultado.ok).toBe(true)

    const data = mocks.txProfileUpdate.mock.calls[0]![0].data as Record<string, unknown>
    expect(data.name).toBe('Carlos Ramírez Servicios')
    expect(data).not.toHaveProperty('slug')

    const auditoria = mocks.registrarAuditoria.mock.calls[0]![0]
    expect(auditoria.antes).toEqual({ nombre: 'Carlos Ramírez', tipo: 'PERSON' })
    expect(auditoria.despues).toEqual({
      nombre: 'Carlos Ramírez Servicios',
      tipo: 'PERSON',
      campos: [],
    })
  })

  it('sin admin mantiene la señal de riesgo con IP y no audita la edición', async () => {
    const resultado = await guardarPerfil('p1', ENTRADA, { ip: '1.2.3.4' })

    expect(resultado).toEqual({ ok: true, data: null })
    expect(mocks.registrarAuditoria).not.toHaveBeenCalled()
    expect(mocks.sincronizarPublicacion).toHaveBeenCalledWith('p1')
    expect(mocks.hashValor).toHaveBeenCalledWith('1.2.3.4')
    expect(mocks.registrarRiesgo).toHaveBeenCalledWith(
      'p1',
      'CAMBIO_DE_IP_POSTERIOR_AL_ALTA',
      { desdeElAlta: 'conexion-distinta' },
    )
  })

  it('si falla la auditoría devuelve DESCONOCIDO y no sincroniza ni registra riesgo', async () => {
    mocks.registrarAuditoria.mockRejectedValue(new Error('auditoría caída'))

    const resultado = await guardarPerfil('p1', ENTRADA, { admin: ACTOR })

    expect(resultado).toEqual({
      ok: false,
      error: 'No pudimos guardar tu perfil. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })
    expect(mocks.sincronizarPublicacion).not.toHaveBeenCalled()
    expect(mocks.registrarRiesgo).not.toHaveBeenCalled()
    expect(mocks.loggerError).toHaveBeenCalled()
  })

  it('si el perfil no existía al leer antes no registra auditoría', async () => {
    mocks.txProfileFindUnique.mockImplementation(
      ({ select }: { select: Record<string, unknown> }) => {
        if ('baseCity' in select) return Promise.resolve(null)
        if ('whatsappE164' in select) return Promise.resolve({ whatsappE164: null })
        if ('licenseNumber' in select) return Promise.resolve({ licenseNumber: null })
        return Promise.resolve(null)
      },
    )

    const resultado = await guardarPerfil('p1', ENTRADA, { admin: ACTOR })

    expect(resultado.ok).toBe(true)
    expect(mocks.registrarAuditoria).not.toHaveBeenCalled()
    expect(mocks.sincronizarPublicacion).toHaveBeenCalledWith('p1')
    expect(mocks.registrarRiesgo).not.toHaveBeenCalled()
  })
})
