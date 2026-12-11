import { NextResponse } from 'next/server'
import { ANUNCIOS } from '@/lib/anuncios'

/**
 * Ruta dinámica para /ads.txt
 *
 * Genera el archivo ads.txt requerido por AdSense.
 * Formato: google.com, pub-XXXXXXXXXXXXXXXX, DIRECT, f08c47fec0942fa0
 *
 * Si no hay ID de cliente configurado, devuelve 404.
 */
export const dynamic = 'force-dynamic'
export const revalidate = 3600 // 1 hora de caché

export async function GET(): Promise<NextResponse> {
  const cliente = ANUNCIOS.cliente

  if (!cliente || !cliente.startsWith('ca-pub-')) {
    return new NextResponse('No hay ID de cliente AdSense configurado', {
      status: 404,
      headers: { 'Content-Type': 'text/plain' },
    })
  }

  const contenido = `google.com, ${cliente.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0`

  return new NextResponse(contenido, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}