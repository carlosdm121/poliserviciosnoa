import { Prisma, ProfileType, Province, UserRole } from '@prisma/client'

import { prisma } from '@/lib/prisma'
import { crearNotificacion } from '@/services/notificaciones'
import { ERROR_CODES, err, ok, type Resultado } from '@/types/resultado'

/**
 * Sistema de reseñas y ranking bayesiano.
 * 
 * Reglas:
 * - Solo clientes que contactaron al profesional pueden reseñar
 * - Una reseña por cliente por perfil
 * - Rating 1-5, comentario opcional
 * - Solo perfiles publicados y aprobados
 */

interface CrearResenaParams {
  profileId: string
  clientId: string
  rating: number
  comment?: string
}

export interface ResenaConCliente {
  id: string
  rating: number
  comment: string | null
  createdAt: Date
  client: {
    id: string
    name: string
  }
}

export interface ResenaStats {
  cantidad: number
  promedio: number
  puntajeBayesiano: number
}

/**
 * Crea o actualiza una reseña.
 * Solo permite un review por cliente por perfil.
 */
export async function crearOActualizarResena(params: CrearResenaParams): Promise<Resultado<{ id: string }>> {
  const { profileId, clientId, rating, comment } = params

  if (rating < 1 || rating > 5) {
    return err('El rating debe ser entre 1 y 5', 'VALIDACION')
  }

  // Verificar que el perfil existe y está publicado
  const perfil = await prisma.profile.findFirst({
    where: { 
      id: profileId, 
      isPublished: true,
      moderationStatus: 'APPROVED'
    },
    select: { id: true, userId: true, slug: true }
  })

  if (!perfil) {
    return err('Perfil no disponible para reseñas', 'NO_ENCONTRADO')
  }

  // Verificar que el cliente no sea el dueño del perfil
  if (perfil.userId === params.clientId) {
    return err('No podés reseñar tu propio perfil', 'SIN_PERMISOS')
  }

  // Verificar que el cliente contactó al profesional
  const contacto = await prisma.contactIntent.findFirst({
    where: {
      profileId: params.profileId,
      clientId: params.clientId,
    },
    select: { id: true }
  })

  if (!contacto) {
    return err('Solo podés reseñar después de contactar al profesional', 'SIN_PERMISOS')
  }

  // Verificar que el cliente es tipo CLIENT
  const cliente = await prisma.user.findUnique({
    where: { id: params.clientId },
    select: { role: true, name: true }
  })

  if (!cliente || cliente.role !== 'CLIENT') {
    return err('Solo cuentas de cliente pueden reseñar', 'SIN_PERMISOS')
  }

  try {
    const resultado = await prisma.$transaction(async (tx) => {
      // Upsert: crear o actualizar
      const existente = await tx.profileReview.findUnique({
        where: {
          profileId_clientId: {
            profileId: params.profileId,
            clientId: params.clientId
          }
        }
      })

      let resena
      if (existente) {
        resena = await tx.profileReview.update({
          where: { id: existente.id },
          data: {
            rating: params.rating,
            comment: params.comment ?? null,
            updatedAt: new Date()
          }
        })
      } else {
        resena = await tx.profileReview.create({
          data: {
            profileId: params.profileId,
            clientId: params.clientId,
            rating: params.rating,
            comment: params.comment ?? null
          }
        })

        const extracto = (params.comment ?? '')
          .replace(/[\r\n]+/g, ' ')
          .trim()
          .slice(0, 80)
        await crearNotificacion(tx, {
          userId: perfil.userId,
          tipo: 'RESENA',
          titulo: 'Reseña nueva',
          mensaje: `${cliente.name ?? 'Un cliente'} te dejó una reseña de ${params.rating}★${extracto ? `: “${extracto}”.` : '.'}`,
          url: `/p/${perfil.slug}`,
          actorId: params.clientId,
        })
      }

      // Actualizar contadores en Profile (opcional: cache de stats)
      await actualizarStatsPerfil(tx, params.profileId)

      return resena
    })

    return ok({ id: resultado.id })
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      // Race condition: ya existe, reintentar
      return crearOActualizarResena(params)
    }
    return err('No pudimos guardar la reseña. Probá de nuevo.', 'DESCONOCIDO')
  }
}

/**
 * Obtiene las reseñas de un perfil con paginación.
 */
export async function obtenerResenasPerfil(params: {
  profileId: string
  pagina?: number
  limite?: number
}): Promise<{ resenas: any[]; total: number }> {
  const pagina = params.pagina ?? 1
  const limite = params.limite ?? 10
  const skip = (pagina - 1) * limite

  const [resenas, total] = await Promise.all([
    prisma.profileReview.findMany({
      where: { profileId: params.profileId },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limite,
      select: {
        id: true,
        rating: true,
        comment: true,
        createdAt: true,
        client: {
          select: { id: true, name: true }
        }
      }
    }),
    prisma.profileReview.count({ where: { profileId: params.profileId } })
  ])

  return { resenas, total }
}

/**
 * Obtiene stats de reseñas para un perfil (cantidad, promedio, puntaje bayesiano).
 */
export async function obtenerStatsResenas(profileId: string): Promise<{
  cantidad: number
  promedio: number
  puntajeBayesiano: number
}> {
  const stats = await prisma.profileReview.aggregate({
    where: { profileId },
    _count: { rating: true },
    _avg: { rating: true }
  })

  const cantidad = stats._count.rating
  const promedio = stats._avg.rating ?? 0

  // Puntaje bayesiano
  const m = 5 // mínimo de confianza
  const c = await obtenerPromedioGlobal() // C global
  
  const v = cantidad
  const r = Number(promedio.toFixed(2))

  const puntajeBayesiano = cantidad === 0 
    ? 0 
    : (v / (v + m)) * r + (m / (v + m)) * c

  return {
    cantidad,
    promedio: Number(promedio.toFixed(2)),
    puntajeBayesiano: Number(puntajeBayesiano.toFixed(3))
  }
}

/**
 * Obtiene el promedio global de todas las reseñas (para C en la fórmula bayesiana).
 */
async function obtenerPromedioGlobal(): Promise<number> {
  const result = await prisma.profileReview.aggregate({
    _avg: { rating: true }
  })
  return Number(result._avg.rating?.toFixed(2) ?? 4.0)
}

/**
 * Obtiene recomendados para el asistente.
 * 
 * Orden:
 * 1. Perfiles con reseñas, por puntaje bayesiano descendente
 * 2. Perfiles "Nuevo" (0 reseñas), orden aleatorio por día (seed = fecha)
 */
export async function obtenerRecomendados(params: {
  rubro: string
  provincia?: string
  ciudad?: string
  limite: number
}): Promise<any[]> {
  const { rubro, provincia, ciudad, limite } = params

  // El ranking vive en la vista ProfileConPuntaje (fuera del schema Prisma):
  // SQL crudo solo para obtener IDs ordenados, y Prisma para la hidratación.
  const condiciones: Prisma.Sql[] = [
    Prisma.sql`p."isPublished" = true
      AND p."moderationStatus" NOT IN ('SUSPENDED', 'REJECTED')
      AND EXISTS (
        SELECT 1 FROM "ProfileCategory" pc2
        JOIN "Category" c ON pc2."categoryId" = c.id
        WHERE pc2."profileId" = p.id
          AND pc2."isPrimary" = true
          AND c.slug = ${rubro}
          AND c."isActive" = true
      )`,
  ]

  // La provincia es opcional: el asistente recomienda igual si no se mencionó.
  if (provincia) {
    condiciones.push(Prisma.sql`AND base.province::text = ${provincia}`)
  }

  if (ciudad) {
    condiciones.push(Prisma.sql`AND (
      base.slug = ${ciudad}
      OR EXISTS (
        SELECT 1 FROM "ProfileCoverage" pcov
        JOIN "City" c2 ON pcov."cityId" = c2.id
        WHERE pcov."profileId" = p.id AND c2.slug = ${ciudad}
      )
      OR p."coversWholeProvince" = true
    )`)
  }

  type FilaRanking = {
    id: string
    puntaje_bayesiano: number | string | null
    cantidad_resenas: number | string | null
    promedio_resenas: number | string | null
  }

  const ranking = await prisma.$queryRaw<FilaRanking[]>(Prisma.sql`
    SELECT p.id, pc.puntaje_bayesiano, pc.cantidad_resenas, pc.promedio_resenas
    FROM "Profile" p
    JOIN "ProfileConPuntaje" pc ON pc.id = p.id
    LEFT JOIN "City" base ON base.id = p."baseCityId"
    WHERE ${Prisma.join(condiciones, ' ')}
    ORDER BY
      CASE WHEN pc.cantidad_resenas > 0 THEN 0 ELSE 1 END,
      pc.puntaje_bayesiano DESC,
      pc.cantidad_resenas DESC
    LIMIT ${limite}
  `)

  const ids = ranking.map((r) => r.id)
  if (ids.length === 0) return []

  const perfiles = await prisma.profile.findMany({
    where: { id: { in: ids } },
    include: { baseCity: true },
  })
  const porId = new Map(perfiles.map((p) => [p.id, p]))

  return ranking.flatMap((r) => {
    const p = porId.get(r.id)
    if (!p) return []
    return [
      {
        ...p,
        puntaje_bayesiano: r.puntaje_bayesiano,
        cantidad_resenas: r.cantidad_resenas,
        promedio_resenas: r.promedio_resenas,
      },
    ]
  })
}

/**
 * Obtiene stats de reseñas para mostrar en UI.
 * Retorna: { cantidad, promedio, texto: "4,8 de 5 · 12 opiniones" }
 */
export async function obtenerResenasStats(profileId: string): Promise<{
  cantidad: number
  promedio: number
  texto: string
}> {
  const stats = await prisma.profileReview.aggregate({
    where: { profileId },
    _count: { rating: true },
    _avg: { rating: true }
  })

  const cantidad = stats._count.rating
  const promedio = stats._avg.rating ?? 0

  return {
    cantidad,
    promedio: Number(promedio.toFixed(1)),
    texto: cantidad === 0 
      ? 'Todavía sin opiniones'
      : `${promedio.toFixed(1)} de 5 · ${cantidad} ${cantidad === 1 ? 'opinión' : 'opiniones'}`
  }
}

/**
 * Verifica si un cliente ya reseñó un perfil.
 */
export async function yaReseno(profileId: string, clientId: string): Promise<boolean> {
  const existe = await prisma.profileReview.findUnique({
    where: {
      profileId_clientId: { profileId, clientId }
    },
    select: { id: true }
  })
  return !!existe
}

/**
 * Elimina una reseña (solo el dueño o admin).
 */
export async function eliminarResena(params: {
  reviewId: string
  clientId: string
  esAdmin?: boolean
}): Promise<Resultado<null>> {
  const resena = await prisma.profileReview.findUnique({
    where: { id: params.reviewId },
    select: { clientId: true, profileId: true }
  })

  if (!resena) {
    return err('Reseña no encontrada', 'NO_ENCONTRADO')
  }

  if (!params.esAdmin && resena.clientId !== params.clientId) {
    return err('No podés borrar esta reseña', 'SIN_PERMISOS')
  }

  await prisma.$transaction(async (tx) => {
    await tx.profileReview.delete({ where: { id: params.reviewId } })
    await actualizarStatsPerfil(tx, resena.profileId)
  })

  return ok(null)
}

/**
 * Actualiza contadores de reseñas en Profile (cache).
 * Se ejecuta en transacción tras crear/actualizar/borrar reseña.
 */
async function actualizarStatsPerfil(tx: any, profileId: string): Promise<void> {
  const stats = await tx.profileReview.aggregate({
    where: { profileId },
    _count: { rating: true },
    _avg: { rating: true }
  })

  // Opcional: guardar en Profile para queries rápidas
  // await tx.profile.update({
  //   where: { id: profileId },
  //   data: {
  //     reviewsCount: stats._count.rating,
  //     reviewsAvg: stats._avg.rating ?? 0
  //   }
  // })
}