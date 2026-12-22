import { readFileSync } from 'node:fs'

import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PerfilInput } from '@/schemas/perfil'

const mocks = vi.hoisted(() => ({
  exigirAdmin: vi.fn(),
  findUnique: vi.fn(),
  guardarPerfil: vi.fn(),
  loggerInfo: vi.fn(),
}))

vi.mock('@/lib/admin-auth', () => ({ exigirAdmin: mocks.exigirAdmin }))
vi.mock('@/lib/prisma', () => ({ prisma: { profile: { findUnique: mocks.findUnique } } }))
vi.mock('@/services/perfil', () => ({ guardarPerfil: mocks.guardarPerfil }))
vi.mock('@/lib/logger', () => ({
  logger: { debug: vi.fn(), info: mocks.loggerInfo, warn: vi.fn(), error: vi.fn() },
}))

import { adminGuardarPerfil } from '@/app/actions/admin/editar-perfil'

const ACTOR = { id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' as const }

const DATOS: PerfilInput = {
  type: 'PERSON',
  name: 'Carlos Ramírez',
  description: 'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.',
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

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exigirAdmin.mockResolvedValue({ ok: true, data: ACTOR })
  mocks.findUnique.mockResolvedValue({ id: 'p1' })
  mocks.guardarPerfil.mockResolvedValue({ ok: true, data: null })
})

describe('adminGuardarPerfil', () => {
  it('sin rol ADMIN devuelve el error sin consultar ni escribir', async () => {
    const rechazo = {
      ok: false,
      error: 'No tenés permisos para hacer esto.',
      code: 'SIN_PERMISOS',
    }
    mocks.exigirAdmin.mockResolvedValue(rechazo)

    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual(rechazo)
    expect(mocks.findUnique).not.toHaveBeenCalled()
    expect(mocks.guardarPerfil).not.toHaveBeenCalled()
  })

  it('si el perfil no existe devuelve NO_ENCONTRADO sin guardar', async () => {
    mocks.findUnique.mockResolvedValue(null)

    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual({
      ok: false,
      error: 'No encontramos ese perfil.',
      code: 'NO_ENCONTRADO',
    })
    expect(mocks.guardarPerfil).not.toHaveBeenCalled()
    expect(mocks.loggerInfo).not.toHaveBeenCalled()
  })

  it('guarda con el actor de auditoría y registra el éxito', async () => {
    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual({ ok: true, data: null })
    expect(mocks.guardarPerfil).toHaveBeenCalledWith('p1', DATOS, { admin: ACTOR })
    expect(mocks.loggerInfo).toHaveBeenCalledWith('admin: perfil editado', {
      admin: 'admin@test.com',
      profileId: 'p1',
    })
  })

  it('traduce el error desconocido del servicio', async () => {
    mocks.guardarPerfil.mockResolvedValue({
      ok: false,
      error: 'No pudimos guardar tu perfil. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })

    const resultado = await adminGuardarPerfil('p1', DATOS)

    expect(resultado).toEqual({
      ok: false,
      error: 'No pudimos guardar el perfil. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })
    expect(mocks.loggerInfo).not.toHaveBeenCalled()
  })

  it('deja pasar los errores de validación y duplicado', async () => {
    const validacion = { ok: false, error: 'Revisá la matrícula.', code: 'VALIDACION' }
    const duplicado = { ok: false, error: 'Ese CUIT ya está registrado.', code: 'DUPLICADO' }

    mocks.guardarPerfil.mockResolvedValueOnce(validacion)
    await expect(adminGuardarPerfil('p1', DATOS)).resolves.toEqual(validacion)

    mocks.guardarPerfil.mockResolvedValueOnce(duplicado)
    await expect(adminGuardarPerfil('p1', DATOS)).resolves.toEqual(duplicado)

    expect(mocks.loggerInfo).not.toHaveBeenCalled()
  })

  it('declara la directiva use server', () => {
    const fuente = readFileSync(
      new URL('../src/app/actions/admin/editar-perfil.ts', import.meta.url),
      'utf8',
    )

    expect(fuente.startsWith("'use server'")).toBe(true)
  })
})
