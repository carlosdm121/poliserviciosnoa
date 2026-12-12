'use server'

import { getServerSession } from 'next-auth'
import { headers } from 'next/headers'

import { authOptions } from '@/lib/auth'
import { logger } from '@/lib/logger'
import { prisma } from '@/lib/prisma'
import { numeroPlataforma } from '@/lib/whatsapp'
import { whatsappSchema } from '@/schemas/contacto'
import { err, ERROR_CODES, ok, type Resultado } from '@/types/resultado'
import { solicitarCodigo } from '@/services/verificacion-whatsapp'

/**
 * Lo que la UI necesita después de pedir el enlace.
 *
 * El código de 6 caracteres NO sale del servidor: el alta se verifica solo
 * tocando el enlace. La fila del código queda como camino alternativo del
 * webhook (scripts y simulador), pero nunca se muestra ni se pide.
 */
export type RespuestaEnlaceWhatsApp = {
  /** Ruta del enlace de un solo uso: al abrirla, el número queda verificado. */
  enlace: string
  expiraEnIso: string
  /** Si además salió por WhatsApp (plantilla de Meta configurada). */
  enlaceEnviado: boolean
  /**
   * Chat con la plataforma y el pedido ya escrito, para cuando la plantilla
   * no salió. El webhook contesta con el enlace al número que lo pidió.
   */
  whatsappUrl: string | null
}

/**
 * Pide el enlace de verificación.
 *
 * El token se devuelve al navegador porque el enlace se tiene que poder tocar
 * desde esta misma pantalla. Es de un solo uso y vive lo mismo que el código;
 * abrirlo es lo que verifica.
 */
export async function pedirEnlaceWhatsApp(
  telefono: string,
): Promise<Resultado<RespuestaEnlaceWhatsApp>> {
  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.id) {
    return err('Iniciá sesión para continuar.', ERROR_CODES.NO_AUTENTICADO)
  }

  const perfil = await prisma.profile.findUnique({
    where: { userId: sesion.user.id },
    select: { id: true },
  })

  if (!perfil) {
    return err('No encontramos tu perfil.', ERROR_CODES.NO_ENCONTRADO)
  }

  // El servidor revalida: el formulario valida para dar buen feedback, pero
  // esta es la frontera real.
  const numero = whatsappSchema.safeParse(telefono)

  if (!numero.success) {
    return err(numero.error.issues[0]?.message ?? 'Revisá el número.', ERROR_CODES.VALIDACION)
  }

  const ip = await ipDelRequest()

  const resultado = await solicitarCodigo(perfil.id, numero.data, ip)

  if (!resultado.ok) {
    return err(resultado.error, resultado.code)
  }

  const plataforma = numeroPlataforma()

  return ok({
    // Relativa a propósito: se toca desde esta misma pantalla, en el mismo
    // origen, y así funciona igual en local y en producción.
    enlace: `/verificar-whatsapp?token=${encodeURIComponent(resultado.data.token)}`,
    expiraEnIso: resultado.data.expiraEnIso,
    enlaceEnviado: resultado.data.enlaceEnviado,
    whatsappUrl: plataforma
      ? `https://wa.me/${plataforma}?text=${encodeURIComponent(`VERIFICAR ${resultado.data.token}`)}`
      : null,
  })
}

/**
 * IP del cliente, para el límite por IP.
 *
 * Se hashea antes de usarla como clave: la IP es un dato personal y en Vercel
 * no hay nada confiable en `x-forwarded-for` para distinguir al usuario real de
 * un proxy. Como clave de rate limiting alcanza con algo estable por conexión.
 */
async function ipDelRequest(): Promise<string | undefined> {
  const headersList = await headers()

  return (
    headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    headersList.get('x-real-ip') ??
    undefined
  )
}

/**
 * Verificación manual, del lado del servidor.
 *
 * Existe como action para que el admin no tenga que tocar la base, pero no se
 * expone en ninguna interfaz todavía: la pantalla de admin es el módulo 4.1.
 * La autorización se revalida acá contra el rol en la base, no contra el token,
 * porque es una acción que marca a alguien como verificado.
 */
export async function verificarWhatsAppComoAdmin(
  profileId: string,
  motivo: string,
): Promise<Resultado<null>> {
  const sesion = await getServerSession(authOptions)

  if (!sesion?.user?.email) {
    return err('Iniciá sesión para continuar.', ERROR_CODES.NO_AUTENTICADO)
  }

  const admin = await prisma.user.findUnique({
    where: { id: sesion.user.id },
    select: { role: true, email: true },
  })

  // Solo ADMIN (no MODERADOR, D41): marcar a alguien como verificado a mano es
  // una acción de confianza alta y queda fuera de la matriz del moderador.
  if (admin?.role !== 'ADMIN') {
    logger.warn('verificación manual sin permisos', { email: admin?.email })
    return err('No tenés permisos para hacer esto.', ERROR_CODES.SIN_PERMISOS)
  }

  const { verificarManualmente } = await import('@/services/verificacion-whatsapp')

  return verificarManualmente(profileId, admin.email, motivo)
}