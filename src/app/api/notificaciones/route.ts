import { getServerSession } from 'next-auth'
import { NextResponse } from 'next/server'

import { authOptions } from '@/lib/auth'
import {
  listarNotificaciones,
  marcarLeida,
  marcarTodasLeidas,
} from '@/services/notificaciones'

export const dynamic = 'force-dynamic'

async function usuarioDeSesion(): Promise<string | null> {
  const session = await getServerSession(authOptions)
  return session?.user?.id ?? null
}

export async function GET(): Promise<NextResponse> {
  const userId = await usuarioDeSesion()

  if (!userId) {
    return NextResponse.json(
      { error: 'Ingresá para ver tus avisos.' },
      { status: 401 },
    )
  }

  return NextResponse.json(await listarNotificaciones(userId))
}

export async function PATCH(request: Request): Promise<NextResponse> {
  const userId = await usuarioDeSesion()

  if (!userId) {
    return NextResponse.json(
      { error: 'Ingresá para ver tus avisos.' },
      { status: 401 },
    )
  }

  let cuerpo: { id?: unknown; todas?: unknown }
  try {
    cuerpo = await request.json()
  } catch {
    return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
  }

  if (cuerpo?.todas === true) {
    await marcarTodasLeidas(userId)
    return NextResponse.json({ ok: true })
  }

  if (typeof cuerpo?.id === 'string' && cuerpo.id.length > 0) {
    await marcarLeida(userId, cuerpo.id)
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ error: 'Pedido inválido.' }, { status: 400 })
}
