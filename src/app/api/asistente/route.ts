import { NextRequest, NextResponse } from 'next/server'

import { logger } from '@/lib/logger'
import { obtenerNombreRubro, sugerirRubros } from '@/lib/catalogo'
import {
  LARGO_MAXIMO_MENSAJE,
  extraerParametros,
  leerContexto,
  leerMensaje,
} from '@/lib/asistente'
import { ipHasheada } from '@/lib/peticion'
import { rateLimit } from '@/lib/ratelimit'
import { obtenerRecomendados } from '@/services/resenas'

export const dynamic = 'force-dynamic'

/**
 * POST /api/asistente
 * Body: { mensaje: string, contexto?: { rubro?: string, provincia?: string } }
 *
 * Clasifica el mensaje en un rubro del catálogo real y devuelve recomendaciones
 * usando ranking bayesiano. El contexto conserva el rubro y la provincia de los
 * mensajes anteriores; el mensaje actual siempre gana.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    // El límite va antes de tocar la base: es un endpoint público.
    const ipHash = await ipHasheada()
    const resultadoLimite = await rateLimit(`asistente:ip:${ipHash}`, 30, 60)

    if (resultadoLimite.limitado) {
      return NextResponse.json(
        { error: 'Demasiadas consultas. Probá en un minuto.' },
        { status: 429 },
      )
    }

    // JSON roto es un error del cliente, no del servidor: cae en el 400.
    const body = await request.json().catch(() => null)
    const mensaje = leerMensaje(body?.mensaje)

    if (!mensaje) {
      return NextResponse.json(
        {
          error: `El mensaje tiene que tener entre 1 y ${LARGO_MAXIMO_MENSAJE} caracteres.`,
        },
        { status: 400 },
      )
    }

    const params = extraerParametros(mensaje, leerContexto(body?.contexto))

    if (!params.rubro) {
      return NextResponse.json({
        tipo: 'pregunta',
        respuesta:
          'Contame qué está pasando o qué servicio necesitás. Por ejemplo: pérdida de agua, no hay luz, limpieza.',
        necesita: { rubro: true },
        parametros: params,
        sugerencias: sugerirRubros(mensaje),
      })
    }

    const recomendados = await obtenerRecomendados({
      rubro: params.rubro,
      provincia: params.provincia,
      limite: params.limite ?? 5,
    })

    const nombreRubro = obtenerNombreRubro(params.rubro) ?? params.rubro

    if (recomendados.length === 0) {
      return NextResponse.json({
        tipo: 'sin_resultados',
        respuesta: params.provincia
          ? `No encontré profesionales de ${nombreRubro} en ${params.provincia}. Probá con otro rubro o provincia.`
          : `No encontré profesionales de ${nombreRubro}. Probá con otro rubro.`,
        parametros: params,
      })
    }

    const items = recomendados.map((p: any) => ({
      id: p.id,
      slug: p.slug,
      nombre: p.name,
      rubro: params.rubro,
      provincia: params.provincia ?? null,
      ciudad: p.baseCity?.name ?? null,
      puntajeBayesiano: Number(p.puntaje_bayesiano ?? 0),
      cantidadResenas: Number(p.cantidad_resenas ?? 0),
      promedioResenas: Number(p.promedio_resenas ?? 0),
      logoUrl: p.logoUrl,
      avatarUrl: p.avatarUrl,
      companyVerified: p.companyVerifiedAt !== null,
      whatsappVerified: p.whatsappVerifiedAt !== null,
      heartsCount: p.heartsCount,
    }))

    return NextResponse.json({
      tipo: 'recomendaciones',
      respuesta: `Encontré ${items.length} profesional${items.length > 1 ? 'es' : ''} para vos:`,
      items,
      parametros: params,
    })
  } catch (error) {
    logger.error('Error en asistente', { error })
    return NextResponse.json(
      { error: 'Error interno del asistente' },
      { status: 500 },
    )
  }
}
