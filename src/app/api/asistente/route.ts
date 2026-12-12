import { NextRequest, NextResponse } from 'next/server'

import { logger } from '@/lib/logger'
import { inferirRubroDesdeTexto, obtenerNombreRubro } from '@/lib/catalogo'
import { obtenerRecomendados } from '@/services/resenas'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'

export const dynamic = 'force-dynamic'

/**
 * POST /api/asistente
 * Body: { mensaje: string }
 *
 * Clasifica el mensaje en un rubro del catálogo real y devuelve recomendaciones
 * usando ranking bayesiano. La provincia es opcional: si no se menciona, se
 * busca en todas.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = await request.json()
    const mensaje = body.mensaje?.trim()

    if (!mensaje) {
      return NextResponse.json(
        { error: 'Mensaje vacío' },
        { status: 400 }
      )
    }

    const params = extraerParametros(mensaje)

    if (!params.rubro) {
      return NextResponse.json({
        tipo: 'pregunta',
        respuesta: 'Entendido. ¿Qué servicio necesitás? Por ejemplo: plomero, electricista, masajista.',
        necesita: { rubro: true }
      })
    }

    const recomendados = await obtenerRecomendados({
      rubro: params.rubro,
      provincia: params.provincia,
      limite: params.limite ?? 5
    })

    const nombreRubro = obtenerNombreRubro(params.rubro) ?? params.rubro

    if (recomendados.length === 0) {
      return NextResponse.json({
        tipo: 'sin_resultados',
        respuesta: params.provincia
          ? `No encontré profesionales de ${nombreRubro} en ${params.provincia}. Probá con otro rubro o provincia.`
          : `No encontré profesionales de ${nombreRubro}. Probá con otro rubro.`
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
      heartsCount: p.heartsCount
    }))

    return NextResponse.json({
      tipo: 'recomendaciones',
      respuesta: `Encontré ${items.length} profesional${items.length > 1 ? 'es' : ''} para vos:`,
      items,
      parametros: params
    })

  } catch (error) {
    logger.error('Error en asistente', { error })
    return NextResponse.json(
      { error: 'Error interno del asistente' },
      { status: 500 }
    )
  }
}

/**
 * Extrae rubro, provincia y límite de un mensaje en lenguaje natural.
 *
 * El rubro sale del catálogo real (`prisma/data/categories.ts`), no de una
 * lista hardcodeada: así "masajista", "gasista" o cualquier nombre de rubro
 * nuevo funcionan sin tocar este archivo.
 */
function extraerParametros(mensaje: string): {
  rubro?: string
  provincia?: string
  limite?: number
} {
  const msg = mensaje.toLowerCase()

  let provincia: string | undefined
  for (const prov of PROVINCIAS_LISTA) {
    const datos = PROVINCIAS[prov]
    if (msg.includes(datos.nombre.toLowerCase()) || msg.includes(datos.slug)) {
      provincia = prov
      break
    }
    if (msg.includes(datos.capital.toLowerCase())) {
      provincia = prov
      break
    }
  }

  const limiteMatch = msg.match(/(?:top|primeros?|mejores?)\s+(\d+)|(\d+)\s+profesionales?/)
  const limite = limiteMatch ? parseInt(limiteMatch[1] ?? limiteMatch[2] ?? '5', 10) : undefined

  return { rubro: inferirRubroDesdeTexto(mensaje), provincia, limite }
}
