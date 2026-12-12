import { NextResponse } from 'next/server'

import { getServerSession } from 'next-auth'

import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { subirDesdeServidor } from '@/lib/cloudinary'

/**
 * Sube y guarda la foto de perfil del profesional.
 *
 * Va por una ruta propia y no por la de galería: el avatar no cuenta para el
 * límite de 20 fotos ni cambia el estado de publicación del perfil.
 */
export const dynamic = 'force-dynamic'

export async function POST(request: Request): Promise<Response> {
  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.id) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const perfil = await prisma.profile.findUnique({
    where: { userId: sesion.user.id },
    select: { id: true },
  })

  if (!perfil) {
    return NextResponse.json({ error: 'No tenés un perfil todavía.' }, { status: 404 })
  }

  const formData = await request.formData()
  const archivo = formData.get('file')

  if (!(archivo instanceof Blob)) {
    return NextResponse.json({ error: 'Falta la foto a subir.' }, { status: 400 })
  }

  try {
    const datos = await subirDesdeServidor(archivo, perfil.id)

    await prisma.profile.update({
      where: { id: perfil.id },
      data: { avatarUrl: datos.url },
    })

    return NextResponse.json({ url: datos.url })
  } catch (error: unknown) {
    const mensaje =
      error instanceof Error
        ? error.message
        : 'No pudimos subir la foto. Probá de nuevo.'

    return NextResponse.json({ error: mensaje }, { status: 500 })
  }
}

export async function DELETE(): Promise<Response> {
  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.id) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
  }

  const perfil = await prisma.profile.findUnique({
    where: { userId: sesion.user.id },
    select: { id: true },
  })

  if (!perfil) {
    return NextResponse.json({ error: 'No tenés un perfil todavía.' }, { status: 404 })
  }

  try {
    await prisma.profile.update({
      where: { id: perfil.id },
      data: { avatarUrl: null },
    })

    return NextResponse.json({ ok: true })
  } catch {
    return NextResponse.json(
      { error: 'No pudimos quitar la foto. Probá de nuevo.' },
      { status: 500 },
    )
  }
}
