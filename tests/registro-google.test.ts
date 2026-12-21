import { Prisma } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { RegistroProfesionalGoogleBorrador } from '@/schemas'

const mocks = vi.hoisted(() => ({
  getServerSession: vi.fn(),
  headers: vi.fn(),
  userFindUnique: vi.fn(),
  categoryFindMany: vi.fn(),
  transaction: vi.fn(),
  estaBloqueado: vi.fn(),
  guardarPerfilEnTx: vi.fn(),
  loggerError: vi.fn(),
}))

vi.mock('next-auth', () => ({ getServerSession: mocks.getServerSession }))
vi.mock('@/lib/auth', () => ({ authOptions: {} }))
vi.mock('next/headers', () => ({ headers: mocks.headers }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: { findUnique: mocks.userFindUnique },
    category: { findMany: mocks.categoryFindMany },
    $transaction: mocks.transaction,
  },
}))
vi.mock('@/lib/peticion', () => ({ ipHasheada: vi.fn(async () => 'ip-hash') }))
vi.mock('@/lib/db/encrypt', () => ({ encryptField: vi.fn(() => 'v1:enc') }))
vi.mock('@/lib/hash', () => ({ hashValor: vi.fn(() => 'hash-valor') }))
vi.mock('@/lib/logger', () => ({
  logger: {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: mocks.loggerError,
  },
}))
vi.mock('@/services/bloqueo', () => ({ estaBloqueado: mocks.estaBloqueado }))
vi.mock('@/services/riesgo', () => ({
  esEmailDesechable: vi.fn(async () => false),
  registrarAltaDesdeIp: vi.fn(),
  registrarRiesgo: vi.fn(),
}))
vi.mock('@/services/perfil', () => ({
  ErrorValidacionPerfil: class extends Error {},
  guardarPerfilEnTx: mocks.guardarPerfilEnTx,
}))
vi.mock('@/services/slug-perfil', () => ({
  generarSlugPerfilUnico: vi.fn(async () => 'ana-perez'),
}))

import { registrarProfesionalConGoogle } from '@/app/actions/registro'

const entrada: RegistroProfesionalGoogleBorrador = {
  type: 'PERSON',
  name: 'Ana Pérez',
  description: 'Ofrezco servicios de plomería y gasista con 10 años de experiencia en la zona.',
  company: {},
  ubicacion: {
    province: 'TUCUMAN',
    baseCityId: 'city1234567890123456789012',
    coversWholeProvince: false,
    otherProvinces: [],
    cityIds: [],
  },
  catalogo: {
    primaryCategoryId: 'cat1234567890123456789012',
    subcategoryIds: [],
    licenseNumber: '',
  },
  whatsapp: '3811234567',
  aceptaTerminos: true,
}

function p2002(target: string[]): Prisma.PrismaClientKnownRequestError {
  return new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
    code: 'P2002',
    clientVersion: 'test',
    meta: { target },
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getServerSession.mockResolvedValue({
    user: { id: 'u1', email: 'ana@gmail.com', role: 'CLIENT' },
  })
  mocks.headers.mockReturnValue({ get: () => null })
  mocks.userFindUnique.mockResolvedValue({
    id: 'u1',
    email: 'ana@gmail.com',
    role: 'CLIENT',
    emailVerified: new Date(),
    profile: null,
  })
  mocks.categoryFindMany.mockResolvedValue([{ id: 'cat1234567890123456789012' }])
  mocks.estaBloqueado.mockResolvedValue(false)
  mocks.guardarPerfilEnTx.mockResolvedValue({ ok: true, data: null })
  mocks.transaction.mockImplementation(
    async (fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        user: { update: vi.fn(async () => ({})) },
        profile: { create: vi.fn(async () => ({ id: 'p1' })) },
      }),
  )
})

describe('registrarProfesionalConGoogle — permisos', () => {
  it('rechaza sin sesión', async () => {
    mocks.getServerSession.mockResolvedValue(null)

    const r = await registrarProfesionalConGoogle(entrada)

    if (r.ok) throw new Error('esperaba error')
    expect(r.code).toBe('NO_AUTENTICADO')
  })

  it('rechaza una cuenta con email sin verificar', async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: 'u1',
      email: 'ana@gmail.com',
      role: 'CLIENT',
      emailVerified: null,
      profile: null,
    })

    const r = await registrarProfesionalConGoogle(entrada)

    if (r.ok) throw new Error('esperaba error')
    expect(r.code).toBe('NO_AUTENTICADO')
  })

  it('rechaza si la cuenta ya tiene perfil', async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: 'u1',
      email: 'ana@gmail.com',
      role: 'CLIENT',
      emailVerified: new Date(),
      profile: { id: 'p1' },
    })

    const r = await registrarProfesionalConGoogle(entrada)

    if (r.ok) throw new Error('esperaba error')
    expect(r.error).toContain('Ya tenés un perfil')
  })

  it('rechaza una cuenta con rol distinto de CLIENT', async () => {
    mocks.userFindUnique.mockResolvedValue({
      id: 'u1',
      email: 'ana@gmail.com',
      role: 'PROFESSIONAL',
      emailVerified: new Date(),
      profile: null,
    })

    const r = await registrarProfesionalConGoogle(entrada)

    if (r.ok) throw new Error('esperaba error')
    expect(r.code).toBe('SIN_PERMISOS')
  })
})

describe('registrarProfesionalConGoogle — alta', () => {
  it('pasa el rol a PROFESSIONAL y crea el perfil con el email de la sesión', async () => {
    const userUpdate = vi.fn(async () => ({}))
    const profileCreate = vi.fn(async () => ({ id: 'p1' }))
    mocks.transaction.mockImplementation(
      async (fn: (tx: unknown) => Promise<unknown>) =>
        fn({ user: { update: userUpdate }, profile: { create: profileCreate } }),
    )

    const r = await registrarProfesionalConGoogle(entrada)

    if (!r.ok) throw new Error(r.error)
    expect(r.data.role).toBe('PROFESSIONAL')
    expect(mocks.estaBloqueado).toHaveBeenCalledWith('EMAIL', 'ana@gmail.com')
    expect(mocks.estaBloqueado).toHaveBeenCalledWith('WHATSAPP_HASH', '5493811234567')
    expect(userUpdate).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { role: 'PROFESSIONAL' },
    })
    expect(profileCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        userId: 'u1',
        name: 'Ana Pérez',
        moderationStatus: 'APPROVED',
      }),
    })
    expect(mocks.guardarPerfilEnTx).toHaveBeenCalled()
  })

  it('avisa cuando el WhatsApp ya está en otro perfil', async () => {
    mocks.transaction.mockImplementation(
      async (fn: (tx: unknown) => Promise<unknown>) =>
        fn({
          user: { update: vi.fn(async () => ({})) },
          profile: { create: vi.fn(async () => Promise.reject(p2002(['whatsappHash']))) },
        }),
    )

    const r = await registrarProfesionalConGoogle(entrada)

    if (r.ok) throw new Error('esperaba error')
    expect(r.error).toContain('WhatsApp')
    expect(r.code).toBe('DUPLICADO')
  })

  it('rechaza datos inválidos sin abrir transacción', async () => {
    const r = await registrarProfesionalConGoogle({ ...entrada, aceptaTerminos: false })

    if (r.ok) throw new Error('esperaba error')
    expect(r.code).toBe('VALIDACION')
    expect(mocks.transaction).not.toHaveBeenCalled()
  })
})
