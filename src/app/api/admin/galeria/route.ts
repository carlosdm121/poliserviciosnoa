import { NextResponse } from 'next/server'

import { exigirSuperAdmin } from '@/lib/admin-auth'
import { subirDesdeServidor } from '@/lib/cloudinary'
import { prisma } from '@/lib/prisma'
import { ERROR_CODES } from '@/types/resultado'
import { registrarAuditoria } from '@/services/auditoria'
import { elegirImagenDelPerfil, eliminarImagen, registrarImagen } from '@/services/galeria'
import { sincronizarPublicacion } from '@/services/publicacion'

/**
 * Fotos de un espacio desde el panel de administración.
 *
 * Misma lógica que la galería del profesional (`services/galeria.ts`), con dos
 * diferencias: el `profileId` lo elige el admin y el permiso se lee de la base
 * en cada request con `exigirSuperAdmin`. No hay rutas públicas nuevas.
 */
export const dynamic = 'force-dynamic'

function estadoHttp(codigo: string | undefined): number {
  if (codigo === ERROR_CODES.NO_AUTENTICADO) return 401
  if (codigo === ERROR_CODES.SIN_PERMISOS) return 403
  if (codigo === ERROR_CODES.NO_ENCONTRADO) return 404
  if (codigo === ERROR_CODES.VALIDACION) return 400
  return 500
}

async function publicadoAhora(profileId: string): Promise<boolean> {
  const resultado = await sincronizarPublicacion(profileId)
  return resultado.ok && resultado.data
}

export async function POST(request: Request): Promise<Response> {
  const admin = await exigirSuperAdmin()
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: estadoHttp(admin.code) })
  }

  const formData = await request.formData()
  const profileId = String(formData.get('profileId') ?? '')
  const archivo = formData.get('file')

  if (!profileId || !(archivo instanceof Blob)) {
    return NextResponse.json(
      { error: 'Falta el espacio o el archivo a subir.' },
      { status: 400 },
    )
  }

  const perfil = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { id: true },
  })

  if (!perfil) {
    return NextResponse.json({ error: 'No encontramos ese espacio.' }, { status: 404 })
  }

  try {
    const subida = await subirDesdeServidor(archivo, profileId)
    const registrada = await registrarImagen(profileId, {
      publicId: subida.publicId,
      url: subida.url,
    })

    if (!registrada.ok) {
      return NextResponse.json(
        { error: registrada.error },
        { status: estadoHttp(registrada.code) },
      )
    }

    await registrarAuditoria({
      actor: admin.data,
      accion: 'perfil.foto_subida',
      entidad: 'Image',
      entidadId: registrada.data.id,
      despues: { profileId },
    })

    return NextResponse.json({
      imagen: registrada.data,
      publicado: await publicadoAhora(profileId),
    })
  } catch (error: unknown) {
    const mensaje =
      error instanceof Error ? error.message : 'No pudimos subir la foto. Probá de nuevo.'

    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}

export async function PATCH(request: Request): Promise<Response> {
  const admin = await exigirSuperAdmin()
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: estadoHttp(admin.code) })
  }

  let cuerpo: { profileId?: unknown; imageId?: unknown; uso?: unknown }

  try {
    cuerpo = (await request.json()) as { profileId?: unknown; imageId?: unknown; uso?: unknown }
  } catch {
    return NextResponse.json({ error: 'El pedido no es válido.' }, { status: 400 })
  }

  const { profileId, imageId, uso } = cuerpo

  if (
    typeof profileId !== 'string' ||
    profileId.length === 0 ||
    (uso !== 'banner' && uso !== 'tarjeta') ||
    !('imageId' in cuerpo) ||
    (imageId !== null && typeof imageId !== 'string')
  ) {
    return NextResponse.json({ error: 'Falta el espacio, la foto o el uso.' }, { status: 400 })
  }

  const perfil = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { id: true },
  })

  if (!perfil) {
    return NextResponse.json({ error: 'No encontramos ese espacio.' }, { status: 404 })
  }

  const elegida = await elegirImagenDelPerfil(profileId, imageId, uso)

  if (!elegida.ok) {
    return NextResponse.json({ error: elegida.error }, { status: estadoHttp(elegida.code) })
  }

  await registrarAuditoria({
    actor: admin.data,
    accion: 'perfil.foto_elegida',
    entidad: 'Image',
    entidadId: imageId,
    despues: { profileId, uso },
  })

  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request): Promise<Response> {
  const admin = await exigirSuperAdmin()
  if (!admin.ok) {
    return NextResponse.json({ error: admin.error }, { status: estadoHttp(admin.code) })
  }

  let cuerpo: { profileId?: string; imageId?: string }

  try {
    cuerpo = (await request.json()) as { profileId?: string; imageId?: string }
  } catch {
    return NextResponse.json({ error: 'El pedido no es válido.' }, { status: 400 })
  }

  if (!cuerpo.profileId || !cuerpo.imageId) {
    return NextResponse.json({ error: 'Falta la foto o el espacio.' }, { status: 400 })
  }

  const borrada = await eliminarImagen(cuerpo.profileId, cuerpo.imageId)

  if (!borrada.ok) {
    return NextResponse.json({ error: borrada.error }, { status: estadoHttp(borrada.code) })
  }

  await registrarAuditoria({
    actor: admin.data,
    accion: 'perfil.foto_borrada',
    entidad: 'Image',
    entidadId: cuerpo.imageId,
    antes: { profileId: cuerpo.profileId },
  })

  return NextResponse.json({
    ok: true,
    publicado: await publicadoAhora(cuerpo.profileId),
  })
}
