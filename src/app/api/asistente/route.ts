import { NextRequest, NextResponse } from 'next/server'

import { logger } from '@/lib/logger'
import { obtenerRecomendados } from '@/services/resenas'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'

export const dynamic = 'force-dynamic'

/**
 * POST /api/asistente
 * Body: { mensaje: string }
 * 
 * Parsea lenguaje natural y devuelve recomendaciones usando ranking bayesiano.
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

    // Extraer parámetros del mensaje
    const params = extraerParametros(mensaje)

    if (!params.rubro || !params.provincia) {
      return NextResponse.json({
        tipo: 'pregunta',
        respuesta: 'Entendido. Para recomendarte profesionales necesito saber: ¿qué servicio buscás y en qué provincia?',
        necesita: { rubro: !params.rubro, provincia: !params.provincia }
      })
    }

    // Llamar a la función de recomendados con ranking bayesiano
    const recomendados = await obtenerRecomendados({
      rubro: params.rubro,
      provincia: params.provincia,
      ciudad: params.ciudad,
      limite: params.limite ?? 5
    })

    if (recomendados.length === 0) {
      return NextResponse.json({
        tipo: 'sin_resultados',
        respuesta: `No encontré profesionales de "${params.rubro}" en ${params.provincia}${params.ciudad ? `, ${params.ciudad}` : ''}. Probá con otro rubro o provincia.`
      })
    }

    // Formatear respuesta
    const items = recomendados.map((p: any) => ({
      id: p.id,
      slug: p.slug,
      nombre: p.name,
      rubro: params.rubro,
      provincia: params.provincia,
      ciudad: p.baseCity?.name ?? p.baseCity,
      puntajeBayesiano: Number(p.puntaje_bayesiano ?? 0),
      cantidadResenas: Number(p.cantidad_resenas ?? 0),
      promedioResenas: Number(p.promedio_resenas ?? 0),
      logoUrl: p.logoUrl,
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
 * Extrae rubro, provincia y ciudad de un mensaje en lenguaje natural.
 * Usa matching simple por palabras clave + sinónimos.
 */
function extraerParametros(mensaje: string): {
  rubro?: string
  provincia?: string
  ciudad?: string
  limite?: number
} {
  const msg = mensaje.toLowerCase()

  // 1. Detectar provincia
  let provincia: string | undefined
  for (const prov of PROVINCIAS_LISTA) {
    const datos = PROVINCIAS[prov]
    if (msg.includes(datos.nombre.toLowerCase()) || msg.includes(datos.slug)) {
      provincia = prov
      break
    }
    // Capital también
    if (msg.includes(datos.capital?.toLowerCase())) {
      provincia = prov
      break
    }
  }

  // 2. Detectar rubro por palabras clave
  const rubrosMap: Record<string, string[]> = {
    'plomeria': ['plomero', 'plomería', 'caño', 'canilla', 'fuga', 'agua', 'desague', 'bomba', 'tanque'],
    'electricidad': ['electricista', 'electricidad', 'cable', 'enchufe', 'luz', 'cortocircuito', 'tablero', 'aire acondicionado', 'aire'],
    'gas-matriculado': ['gasista', 'gas', 'matriculado', 'calefon', 'caldera', 'anafe', 'hornalla'],
    'pintura': ['pintor', 'pintura', 'pintar', 'muro', 'pared', 'techo'],
    'cerrajeria': ['cerrajero', 'cerradura', 'llave', 'candado', 'puerta'],
    'albañileria': ['albañil', 'albañilería', 'ladrillo', 'cemento', 'revoque', 'contrapiso', 'mampostería'],
    'carpinteria': ['carpintero', 'carpintería', 'madera', 'mueble', 'puerta', 'ventana', 'placard'],
    'jardineria': ['jardinero', 'jardín', 'césped', 'poda', 'árbol', 'planta', 'riese'],
    'limpieza': ['limpieza', 'limpiar', 'empleada', 'doméstica', 'aseo'],
    'mudanzas': ['mudanza', 'mudanzas', 'flete', 'transporte', 'camión'],
    'techos': ['techo', 'techos', 'gotera', 'impermeabilizar', 'tejado'],
    'piscinas': ['piscina', 'pileta', 'clorador', 'bomba piscina'],
    'refrigeracion': ['refrigeración', 'heladera', 'freezer', 'cámara frigorífica'],
    'electrodomesticos': ['electrodoméstico', 'lavarropa', 'lavavajillas', 'horno', 'microondas'],
    'cerramientos': ['cerramiento', 'aluminio', 'pvc', 'vidrio', 'ventana', 'balcón'],
    'herrería': ['herrero', 'herrería', 'hierro', 'soldar', 'rejas', 'portón'],
    'vidrios': ['vidrio', 'vidrios', 'cristal', 'espejo', 'ventana rota'],
    'tecnologia': ['técnico', 'computadora', 'pc', 'notebook', 'celular', 'router', 'wifi', 'internet'],
    'seguridad': ['alarma', 'cámara', 'seguridad', 'cerca eléctrica', 'portero'],
    'mascotas': ['veterinario', 'mascota', 'perro', 'gato', 'vacuna'],
  }

  let rubro: string | undefined
  for (const [slug, keywords] of Object.entries(rubrosMap)) {
    if (keywords.some(k => msg.includes(k))) {
      rubro = slug
      break
    }
  }

  // 3. Detectar ciudad (simple: buscar después de "en", "de", "cerca de")
  let ciudad: string | undefined
  const ciudadPatterns = [
    /en\s+([a-záéíóúñ\s]+?)(?:\s|$|\.|,)/,
    /cerca\s+de\s+([a-záéíóúñ\s]+?)(?:\s|$|\.|,)/,
    /de\s+([a-záéíóúñ\s]+?)(?:\s|$|\.|,)/
  ]
  for (const pattern of ciudadPatterns) {
    const match = msg.match(pattern)
    if (match && match[1]) {
      const posible = match[1].trim()
      // Filtrar palabras que no son ciudades
      const noCiudades = ['tucuman', 'salta', 'jujuy', 'catamarca', 'santiago', 'la', 'rioja', 'capital', 'zona', 'ciudad', 'provincia', 'hoy', 'mañana', 'ahora', 'urgente']
      if (!noCiudades.includes(posible) && posible.length > 2) {
        ciudad = posible.replace(/\s+/g, '-')
        break
      }
    }
  }

  // 4. Límite (ej: "top 3", "5 profesionales")
  const limiteMatch = msg.match(/(?:top|primeros?|mejores?)\s+(\d+)|(\d+)\s+profesionales?/)
  const limite = limiteMatch ? parseInt(limiteMatch[1] ?? limiteMatch[2] ?? '5', 10) : undefined

  return { rubro, provincia, ciudad, limite }
}