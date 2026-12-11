import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

import { authOptions } from '@/lib/auth'
import { crearOActualizarResena, eliminarResena } from '@/services/resenas'
import { ERROR_CODES, err, ok } from '@/types/resultado'

/**
 * POST /api/resena - Crear o actualizar reseña
 * Body: { profileId, rating, comment? }
 */
export async function POST(request: Request): Promise<NextResponse> {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    return NextResponse.json(err('Iniciá sesión para reseñar', 'NO_AUTENTICADO'), { status: 401 })
  }

  if (session.user.role !== 'CLIENT') {
    return NextResponse.json(err('Solo cuentas de cliente pueden reseñar', 'SIN_PERMISOS'), { status: 403 })
  }

  try {
    const body = await request.json()
    const { profileId, rating, comment } = body

    if (!profileId || !rating) {
      return NextResponse.json(err('Faltan datos: profileId y rating son requeridos', 'VALIDACION'), { status: 400 })
    }

    const resultado = await crearOActualizarResena({
      profileId,
      clientId: session.user.id,
      rating,
      comment: comment?.trim() || undefined
    })

    if (!resultado.ok) {
      const status = resultado.code === 'NO_ENCONTRADO' ? 404 :
                    resultado.code === 'SIN_PERMISOS' ? 403 :
                    resultado.code === 'VALIDACION' ? 400 : 500
      return NextResponse.json(err(resultado.error, resultado.code), { status })
    }

    return NextResponse.json(ok({ id: resultado.data.id }))
  } catch {
    return NextResponse.json(err('Error inesperado', 'DESCONOCIDO'), { status: 500 })
  }
}

/**
 * DELETE /api/resena?reviewId=xxx - Eliminar reseña
 */
export async function DELETE(request: Request): Promise<NextResponse> {
  const session = await getServerSession(authOptions)

  if (!session?.user?.id) {
    return NextResponse.json(err('Iniciá sesión', 'NO_AUTENTICADO'), { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const reviewId = searchParams.get('reviewId')

  if (!reviewId) {
    return NextResponse.json(err('Falta reviewId', 'VALIDACION'), { status: 400 })
  }

  const esAdmin = session.user.role === 'ADMIN' || session.user.role === 'MODERADOR'

  const resultado = await eliminarResena({
    reviewId,
    clientId: session.user.id,
    esAdmin
  })

  if (!resultado.ok) {
    const status = resultado.code === 'NO_ENCONTRADO' ? 404 :
                  resultado.code === 'SIN_PERMISOS' ? 403 : 500
    return NextResponse.json(err(resultado.error, resultado.code), { status })
  }

  return NextResponse.json(ok(null))
}