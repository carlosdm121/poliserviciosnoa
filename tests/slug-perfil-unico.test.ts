import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  profileFindMany: vi.fn(),
  aliasFindMany: vi.fn(),
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    profile: { findMany: mocks.profileFindMany },
    profileSlugAlias: { findMany: mocks.aliasFindMany },
  },
}))

import { generarSlugPerfilUnico } from '@/services/slug-perfil'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.profileFindMany.mockResolvedValue([])
  mocks.aliasFindMany.mockResolvedValue([])
})

describe('generarSlugPerfilUnico', () => {
  it('devuelve el nombre limpio cuando está libre', async () => {
    await expect(generarSlugPerfilUnico('Ana Pérez')).resolves.toBe('ana-perez')
  })

  it('numera si el slug lo ocupa un perfil existente', async () => {
    mocks.profileFindMany.mockResolvedValue([{ slug: 'ana-perez' }])

    await expect(generarSlugPerfilUnico('Ana Pérez')).resolves.toBe('ana-perez-2')
  })

  it('también evita un slug viejo guardado como alias', async () => {
    mocks.aliasFindMany.mockResolvedValue([{ slug: 'ana-perez' }])

    await expect(generarSlugPerfilUnico('Ana Pérez')).resolves.toBe('ana-perez-2')
  })
})
