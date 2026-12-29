import { Prisma, type NotificationTipo } from '@prisma/client'

import { prisma } from '@/lib/prisma'

export type NotificationItem = {
  id: string
  tipo: NotificationTipo
  titulo: string
  mensaje: string
  url: string
  actorId: string | null
  leidaEn: Date | null
  createdAt: Date
}

/**
 * Crea un aviso in-app dentro de la transacción del hecho que lo origina.
 * Nunca hay autoaviso: si el actor es el destinatario no se crea nada.
 */
export async function crearNotificacion(
  tx: Prisma.TransactionClient,
  datos: {
    userId: string
    tipo: NotificationTipo
    titulo: string
    mensaje: string
    url: string
    actorId?: string | null
  },
): Promise<void> {
  if (datos.actorId && datos.actorId === datos.userId) return

  await tx.notification.create({
    data: {
      userId: datos.userId,
      tipo: datos.tipo,
      titulo: datos.titulo,
      mensaje: datos.mensaje,
      url: datos.url,
      actorId: datos.actorId ?? null,
    },
  })
}

export async function listarNotificaciones(
  userId: string,
): Promise<{ items: NotificationItem[]; noLeidas: number }> {
  const [items, noLeidas] = await Promise.all([
    prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 20,
    }),
    prisma.notification.count({ where: { userId, leidaEn: null } }),
  ])

  return { items, noLeidas }
}

export async function marcarLeida(userId: string, id: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { id, userId, leidaEn: null },
    data: { leidaEn: new Date() },
  })
}

export async function marcarTodasLeidas(userId: string): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, leidaEn: null },
    data: { leidaEn: new Date() },
  })
}
