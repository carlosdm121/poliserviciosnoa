import { Province, ProfileType, TeamSize, UserRole } from '@prisma/client'

import { PROVINCIAS_DATOS } from './provincias-datos'

/**
 * Etiquetas legibles de las provincias, para URLs y textos de la interfaz.
 *
 * La fuente es `provincias-datos.ts`, compartida con el middleware. El orden
 * del objeto es el de presentación: Tucumán primero y el resto alfabético.
 */
export const PROVINCIAS = PROVINCIAS_DATOS

/** URL pública canónica del sitio. Una sola fuente para canonical, sitemap, robots, OG y JSON-LD. */
export const SITIO_URL = 'https://poliserviciosnoa.com'

/** Tarjetas por página en la búsqueda de profesionales. */
export const RESULTADOS_POR_PAGINA = 12

export type ProvinceSlug = (typeof PROVINCIAS)[Province]['slug']

/** Todas las provincias, en el orden en que se muestran al usuario. */
export const PROVINCIAS_LISTA = Object.keys(PROVINCIAS) as Province[]

/** Convierte el slug de URL al enum de Prisma. `undefined` si no existe. */
export function provinceDesdeSlug(slug: string): Province | undefined {
  return PROVINCIAS_LISTA.find((p) => PROVINCIAS[p].slug === slug.toLowerCase())
}

/**
 * Genera un slug para URLs y nombres únicos.
 *
 * Se usa `normalize('NFD')` para separar los acentos y luego se quita el
 * diacrítico con el rango de marcas combinantes. Sin esto, "Peluquería" y
 * "Peluqueria" serían dos registros distintos y dos URLs distintas.
 *
 * @param texto Texto libre del usuario.
 * @returns Slug en minúsculas, sin acentos ni caracteres especiales.
 */
export function slugificar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

/**
 * Convierte un nombre propio en el nombre legible que va en la URL pública.
 *
 * Ejemplo: "Carlos Ramírez" -> "carlos-ramirez-3821"
 *
 * Se agrega un sufijo corto porque dos profesionales pueden llamarse igual.
 * Sin el sufijo, el segundo que se registra no encuentra su perfil y el
 * primero se queda con la URL. El sufijo es aleatorio justamente para que no
 * haya que adivinarlo ni recorrer IDs en orden.
 */
export function generarSlugPerfil(nombre: string): string {
  const base = slugificar(nombre) || 'profesional'
  const sufijo = Math.random().toString(36).slice(2, 6)
  return `${base}-${sufijo}`
}

export const TIPOS_PERFIL = {
  [ProfileType.PERSON]: {
    etiqueta: 'Persona',
    descripcion: 'Trabajás vos',
  },
  [ProfileType.COMPANY]: {
    etiqueta: 'Empresa',
    descripcion: 'Tenés un equipo o local',
  },
} as const satisfies Record<ProfileType, { etiqueta: string; descripcion: string }>

/** Rango de personas que trabaja en una empresa, para mostrar en la card. */
export const EQUIPOS = {
  [TeamSize.T1_5]: '1 a 5 personas',
  [TeamSize.T6_20]: '6 a 20 personas',
  [TeamSize.T21_50]: '21 a 50 personas',
  [TeamSize.T50_PLUS]: '+50 personas',
} as const satisfies Record<TeamSize, string>

export const ROLES = {
  [UserRole.PROFESSIONAL]: 'Profesional',
  [UserRole.CLIENT]: 'Cliente',
  [UserRole.MODERADOR]: 'Moderación',
  [UserRole.ADMIN]: 'Administraci.n',
} as const satisfies Record<UserRole, string>

/**
 * Mensaje de WhatsApp predefinido que se envía al contactar.
 *
 * Va en una constante compartida porque el cliente lo necesita para armar el
 * enlace y el servidor lo necesita para registrar el contacto: si vivieran en
 * dos lugares distintos, con el tiempo divergirían y medio mundo recibiría
 * mensajes con el nombre viejo de la página.
 */
export const NOMBRE_PAGINA = 'PoliserviciosNOA'

export const MENSAJE_CONTACTO =
  'Hola, te vi en la pagina de PoliserviciosNOA y me gustaria contratar tus servicios, necesito mas informacion'

/** Construye el enlace de WhatsApp con el mensaje ya codificado. */
export function enlaceWhatsApp(numero: string): string {
  return `https://wa.me/${numero}?text=${encodeURIComponent(MENSAJE_CONTACTO)}`
}

/**
 * Número público de WhatsApp que figura en el sitio.
 *
 * Se usa para el aviso de pago: el comprobante se manda ahí, sin excepción.
 */
export const WHATSAPP_PUBLICO = '+54 9 381 213-7880'

/** Enlace para enviar el comprobante de pago, con el mensaje ya escrito. */
export function enlaceComprobantePago(): string {
  const numero = WHATSAPP_PUBLICO.replace(/\D/g, '')

  return `https://wa.me/${numero}?text=${encodeURIComponent('Hola, envío el comprobante de pago de mi suscripción en PoliserviciosNOA.')}`
}

/**
 * Ruta de destino tras ingresar, según el rol.
 *
 * `/panel` es solo para profesionales: un cliente ahí ve el alta de
 * profesional, que no es lo suyo. La usan el login, el header (estado de
 * sesión) y la página de login (rebote si ya hay sesión).
 */
export function rutaPorRol(rol: string | null | undefined): string {
  if (rol === 'ADMIN' || rol === 'MODERADOR') return '/admin'
  if (rol === 'CLIENT') return '/mis-contactos'
  return '/panel'
}

/**
 * WhatsApp del portal.
 *
 * Es el número del dueño: lo usa el botón "Comunicate" del header. Vive acá y
 * no duplicado en cada pantalla, para que un cambio de número no deje la mitad
 * de los botones apuntando al viejo.
 */
export const WHATSAPP_PORTAL_NUMERO = '5493812137880'

/**
 * Mensaje del botón "Comunicate" del header.
 *
 * Es una consulta sobre la plataforma ("quiero ingresar"), no la contratación
 * de un profesional: por eso NO reusa `MENSAJE_CONTACTO`, que es el texto que
 * abre el chat con el profesional al contactarlo desde su card o perfil.
 */
export const MENSAJE_CONSULTA_PORTAL =
  'Hola, quiero ingresar a PoliserviciosNOA, necesito mas informacion de la pagina'

/** Enlace del botón "Comunicate": chat directo con el WhatsApp del portal. */
export function enlaceConsultaPortal(): string {
  return `https://wa.me/${WHATSAPP_PORTAL_NUMERO}?text=${encodeURIComponent(MENSAJE_CONSULTA_PORTAL)}`
}

/**
 * Mensaje de quien olvidó su contraseña.
 *
 * La recuperación es manual a propósito: la persona escribe al WhatsApp del
 * portal y el administrador le genera una clave nueva desde el panel. Pedirle
 * el email en el mensaje ahorra el ida y vuelta para identificarla.
 */
export const MENSAJE_RECUPERACION_PASSWORD =
  'Hola, olvidé mi contraseña de PoliserviciosNOA. Mi email de la cuenta es: '

/** Enlace del login para pedir el reseteo de contraseña por WhatsApp. */
export function enlaceRecuperacionPassword(): string {
  return `https://wa.me/${WHATSAPP_PORTAL_NUMERO}?text=${encodeURIComponent(MENSAJE_RECUPERACION_PASSWORD)}`
}
