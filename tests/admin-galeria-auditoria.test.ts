// tests/admin-galeria-auditoria.test.ts
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  exigirSuperAdmin: vi.fn(),
  findUnique: vi.fn(),
  subir: vi.fn(),
  registrarImagen: vi.fn(),
  eliminarImagen: vi.fn(),
  elegir: vi.fn(),
  sincronizar: vi.fn(),
  auditar: vi.fn(),
}))

vi.mock('next/server', () => ({
  NextResponse: {
    json: (cuerpo: unknown, init?: { status?: number }) =>
      new Response(JSON.stringify(cuerpo), {
        status: init?.status ?? 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  },
}))

vi.mock('@/lib/admin-auth', () => ({ exigirSuperAdmin: mocks.exigirSuperAdmin }))
vi.mock('@/lib/cloudinary', () => ({ subirDesdeServidor: mocks.subir }))
vi.mock('@/lib/prisma', () => ({ prisma: { profile: { findUnique: mocks.findUnique } } }))
vi.mock('@/services/galeria', () => ({
  registrarImagen: mocks.registrarImagen,
  eliminarImagen: mocks.eliminarImagen,
  elegirImagenDelPerfil: mocks.elegir,
}))
vi.mock('@/services/publicacion', () => ({ sincronizarPublicacion: mocks.sincronizar }))
vi.mock('@/services/auditoria', () => ({ registrarAuditoria: mocks.auditar }))

import { DELETE, PATCH, POST } from '@/app/api/admin/galeria/route'

const ACTOR = { id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' as const }

const IMAGEN = {
  id: 'img-1',
  publicId: 'perfiles/p1/foto',
  url: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/foto.jpg',
  width: 800,
  height: 600,
  sortOrder: 0,
  isHidden: false,
}

function pedidoPost(): Request {
  const formData = new FormData()
  formData.set('profileId', 'p1')
  formData.set('file', new Blob(['x'], { type: 'image/jpeg' }))

  return new Request('http://localhost/api/admin/galeria', { method: 'POST', body: formData })
}

function pedidoPatch(cuerpo: unknown = { profileId: 'p1', imageId: 'img-1', uso: 'banner' }): Request {
  return new Request('http://localhost/api/admin/galeria', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
  })
}

function pedidoDelete(cuerpo: unknown = { profileId: 'p1', imageId: 'img-1' }): Request {
  return new Request('http://localhost/api/admin/galeria', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
  })
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exigirSuperAdmin.mockResolvedValue({ ok: true, data: ACTOR })
  mocks.findUnique.mockResolvedValue({ id: 'p1' })
  mocks.subir.mockResolvedValue({
    publicId: IMAGEN.publicId,
    url: IMAGEN.url,
  })
  mocks.registrarImagen.mockResolvedValue({ ok: true, data: IMAGEN })
  mocks.eliminarImagen.mockResolvedValue({ ok: true, data: null })
  mocks.elegir.mockResolvedValue({ ok: true, data: null })
  mocks.sincronizar.mockResolvedValue({ ok: true, data: true })
  mocks.auditar.mockResolvedValue(undefined)
})

describe('auditoría de fotos del panel', () => {
  it('audita la subida con actor, id y profileId, sin URL ni publicId', async () => {
    const respuesta = await POST(pedidoPost())

    expect(respuesta.status).toBe(200)
    await expect(respuesta.json()).resolves.toEqual({ imagen: IMAGEN, publicado: true })
    expect(mocks.auditar).toHaveBeenCalledTimes(1)

    const entrada = mocks.auditar.mock.calls[0]![0]
    expect(entrada).toEqual({
      actor: ACTOR,
      accion: 'perfil.foto_subida',
      entidad: 'Image',
      entidadId: 'img-1',
      despues: { profileId: 'p1' },
    })

    const serializada = JSON.stringify(entrada)
    expect(serializada).not.toContain('res.cloudinary.com')
    expect(serializada).not.toContain('perfiles/p1/foto')
  })

  it('audita el borrado con el id de la imagen y el profileId', async () => {
    const respuesta = await DELETE(pedidoDelete())

    expect(respuesta.status).toBe(200)
    await expect(respuesta.json()).resolves.toEqual({ ok: true, publicado: true })
    expect(mocks.auditar).toHaveBeenCalledTimes(1)

    const entrada = mocks.auditar.mock.calls[0]![0]
    expect(entrada).toEqual({
      actor: ACTOR,
      accion: 'perfil.foto_borrada',
      entidad: 'Image',
      entidadId: 'img-1',
      antes: { profileId: 'p1' },
    })

    const serializada = JSON.stringify(entrada)
    expect(serializada).not.toContain('res.cloudinary.com')
    expect(serializada).not.toContain('perfiles/p1/foto')
  })

  it('sin permiso responde 403 y no audita', async () => {
    mocks.exigirSuperAdmin.mockResolvedValue({
      ok: false,
      error: 'No tenés permisos para hacer esto.',
      code: 'SIN_PERMISOS',
    })

    const respuesta = await POST(pedidoPost())

    expect(respuesta.status).toBe(403)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('si falla el registro de la foto no audita', async () => {
    mocks.registrarImagen.mockResolvedValue({
      ok: false,
      error: 'No pudimos guardar la imagen. Probá de nuevo.',
      code: 'DESCONOCIDO',
    })

    const respuesta = await POST(pedidoPost())

    expect(respuesta.status).toBe(500)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('si falla el borrado de la foto no audita', async () => {
    mocks.eliminarImagen.mockResolvedValue({
      ok: false,
      error: 'No encontramos esa foto.',
      code: 'NO_ENCONTRADO',
    })

    const respuesta = await DELETE(pedidoDelete())

    expect(respuesta.status).toBe(404)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('audita la elección de foto de banner', async () => {
    const respuesta = await PATCH(pedidoPatch())

    expect(respuesta.status).toBe(200)
    await expect(respuesta.json()).resolves.toEqual({ ok: true })
    expect(mocks.elegir).toHaveBeenCalledWith('p1', 'img-1', 'banner')
    expect(mocks.auditar).toHaveBeenCalledTimes(1)
    expect(mocks.auditar.mock.calls[0]![0]).toEqual({
      actor: ACTOR,
      accion: 'perfil.foto_elegida',
      entidad: 'Image',
      entidadId: 'img-1',
      despues: { profileId: 'p1', uso: 'banner' },
    })
  })

  it('audita limpiar la tarjeta con imageId null', async () => {
    const respuesta = await PATCH(
      pedidoPatch({ profileId: 'p1', imageId: null, uso: 'tarjeta' }),
    )

    expect(respuesta.status).toBe(200)
    expect(mocks.elegir).toHaveBeenCalledWith('p1', null, 'tarjeta')
    expect(mocks.auditar.mock.calls[0]![0]).toEqual({
      actor: ACTOR,
      accion: 'perfil.foto_elegida',
      entidad: 'Image',
      entidadId: null,
      despues: { profileId: 'p1', uso: 'tarjeta' },
    })
  })

  it('PATCH sin permiso responde 403 y no audita', async () => {
    mocks.exigirSuperAdmin.mockResolvedValue({
      ok: false,
      error: 'No tenés permisos para hacer esto.',
      code: 'SIN_PERMISOS',
    })

    const respuesta = await PATCH(pedidoPatch())

    expect(respuesta.status).toBe(403)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('PATCH con perfil inexistente responde 404 y no audita', async () => {
    mocks.findUnique.mockResolvedValue(null)

    const respuesta = await PATCH(pedidoPatch())

    expect(respuesta.status).toBe(404)
    expect(mocks.elegir).not.toHaveBeenCalled()
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('PATCH rechaza uso inválido, imageId faltante y JSON inválido', async () => {
    expect((await PATCH(pedidoPatch({ profileId: 'p1', imageId: 'img-1', uso: 'otra' }))).status).toBe(400)
    expect((await PATCH(pedidoPatch({ profileId: 'p1', uso: 'banner' }))).status).toBe(400)
    expect((await PATCH(pedidoPatch('{no es json'))).status).toBe(400)
    expect(mocks.elegir).not.toHaveBeenCalled()
    expect(mocks.auditar).not.toHaveBeenCalled()
  })

  it('si falla elegir la foto no audita y mapea el error', async () => {
    mocks.elegir.mockResolvedValue({
      ok: false,
      error: 'No encontramos esa foto.',
      code: 'NO_ENCONTRADO',
    })

    expect((await PATCH(pedidoPatch())).status).toBe(404)
    expect(mocks.auditar).not.toHaveBeenCalled()

    mocks.elegir.mockResolvedValue({
      ok: false,
      error: 'No pudimos guardar.',
      code: 'DESCONOCIDO',
    })

    expect((await PATCH(pedidoPatch())).status).toBe(500)
    expect(mocks.auditar).not.toHaveBeenCalled()
  })
})
