import { MetadataRoute } from 'next'

import { SITIO_URL } from '@/lib/constantes'

const BASE_URL = SITIO_URL

/**
 * Genera robots.txt dinámico.
 *
 * Permite indexar:
 * - Home, buscar, publica-tu-servicio, ayuda, páginas legales
 * - Perfiles públicos (/p/... o /slug)
 * - Provincias y combinaciones provincia/rubro/ciudad
 *
 * Bloquea:
 * - /api/*, /login, /registro, /panel/*, /admin/*, /mis-contactos/*
 * - Flujos de verificación, baja, arrepentimiento, soporte, etc.
 * - Páginas que requieren auth o son funcionales, no de contenido
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/buscar',
          '/publica-tu-servicio',
          '/ayuda',
          '/terminos',
          '/privacidad',
          '/politica-de-pagos',
          '/tucuman/',
          '/salta/',
          '/santiago-del-estero/',
          '/catamarca/',
          '/jujuy/',
          '/p/',
        ],
        disallow: [
          '/api/',
          '/login',
          '/registro',
          '/panel/',
          '/admin/',
          '/mis-contactos/',
          '/verificar-whatsapp',
          '/verificar-email',
          '/reenviar-verificacion',
          '/baja',
          '/arrepentimiento',
          '/soporte',
          '/libro-de-quejas',
          '/invitacion/',
          '/no-autorizado',
          '/error',
          '/dev-card-preview',
          '/solicitar-codigo-promocional',
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  }
}