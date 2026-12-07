'use server'

import { randomBytes } from 'node:crypto'

import { TipoCupon } from '@prisma/client'
import { z } from 'zod'

import { exigirAdmin } from '@/lib/admin-auth'
import { logger } from '@/lib/logger'
import { registrarAuditoria, type ActorAuditoria } from '@/services/auditoria'
import { crearCupon } from '@/services/cupones'
import { ERROR_CODES } from '@/types/resultado'

const PREFIJO = 'PROMO-'
const LOTE_MAXIMO = 200
const INTENTOS_POR_CODIGO = 20

// Sin 0, O, 1, I ni L: son los caracteres que se confunden al leer el código
// por chat o en una captura. Son 31 símbolos (23 letras + 8 dígitos).
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

export type DatosGeneracionCodigosPromo = {
  /** Total pedido en el formulario. Sin tope de negocio. */
  cantidadTotal: number
  /** Códigos a crear en esta llamada. La UI manda de a 200 como máximo. */
  cantidadLote: number
  /** Cuántos ya se crearon en lotes anteriores de la misma tanda. */
  creadosPrevios: number
  mesesGratis: number
  usosPorCodigo: number
  vigenteHasta: string
}

/**
 * Estado que consume el generador del panel.
 *
 * `codigos` viaja también con `ok: false` cuando un lote se corta a la
 * mitad: esos códigos ya existen en la base y hay que mostrarlos igual,
 * porque son los que el admin tiene que repartir.
 */
export type EstadoGeneracionCodigosPromo =
  | { ok: true; codigos: string[] }
  | { ok: false; error: string; codigos: string[] }

const esquemaGeneracion = z
  .object({
    cantidadTotal: z
      .number({ required_error: 'Escribí la cantidad de códigos a generar.' })
      .int('La cantidad debe ser un número entero.')
      .min(1, 'La cantidad debe ser al menos 1.'),
    cantidadLote: z
      .number({ required_error: 'Falta la cantidad del lote.' })
      .int('La cantidad del lote debe ser un número entero.')
      .min(1, 'El lote debe tener al menos 1 código.')
      .max(LOTE_MAXIMO, `Cada lote puede tener hasta ${LOTE_MAXIMO} códigos.`),
    creadosPrevios: z
      .number({ required_error: 'Falta el conteo de códigos ya creados.' })
      .int('El conteo de códigos creados debe ser un número entero.')
      .min(0, 'El conteo de códigos creados no puede ser negativo.'),
    mesesGratis: z
      .number({ required_error: 'Escribí cuántos meses gratis otorga cada código.' })
      .int('Los meses gratis deben ser un número entero.')
      .min(1, 'Cada código debe otorgar al menos 1 mes gratis.')
      .max(12, 'Cada código puede otorgar como máximo 12 meses gratis.'),
    usosPorCodigo: z
      .number({ required_error: 'Escribí cuántos usos tiene cada código.' })
      .int('Los usos por código deben ser un número entero.')
      .min(1, 'Cada código debe permitir al menos 1 uso.'),
    vigenteHasta: z.coerce.date({
      invalid_type_error: 'Escribí una fecha de vigencia válida.',
    }),
  })
  .superRefine((datos, ctx) => {
    if (datos.creadosPrevios >= datos.cantidadTotal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['creadosPrevios'],
        message: 'Ya se crearon todos los códigos pedidos.',
      })
    }

    if (datos.creadosPrevios + datos.cantidadLote > datos.cantidadTotal) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cantidadLote'],
        message: 'El lote supera la cantidad de códigos que faltan crear.',
      })
    }

    if (datos.vigenteHasta.getTime() <= Date.now()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['vigenteHasta'],
        message: 'La vigencia debe ser una fecha futura.',
      })
    }
  })

/**
 * Código `PROMO-XXXXXX` con bytes del sistema.
 *
 * Se aceptan solo bytes por debajo de 248 (31 × 8): así cada símbolo sale con
 * la misma probabilidad y no hay sesgo de módulo. El resto se descarta y se
 * piden bytes nuevos.
 */
function codigoAleatorio(): string {
  let sufijo = ''

  while (sufijo.length < 6) {
    const bytes = randomBytes(6 - sufijo.length)

    for (const byte of bytes) {
      if (byte < 248) {
        sufijo += ALFABETO[byte % ALFABETO.length]

        if (sufijo.length === 6) break
      }
    }
  }

  return `${PREFIJO}${sufijo}`
}

type DatosAuditoriaLote = {
  cantidadTotal: number
  cantidadLote: number
  creadosPrevios: number
  creadosEnLote: number
  mesesGratis: number
  usosPorCodigo: number
  vigenteDesde: Date
  vigenteHasta: Date
  error?: string
}

/**
 * Deja rastro de la tanda en `AuditLog`.
 *
 * Se guarda quién, cuántos y con qué parámetros, pero nunca los códigos: son
 * credenciales de un solo uso y duplicarlos en la auditoría solo agranda la
 * superficie si esa tabla se filtra.
 */
async function auditarLote(
  actor: ActorAuditoria,
  datos: DatosAuditoriaLote,
): Promise<boolean> {
  try {
    await registrarAuditoria({
      actor,
      accion: 'cupon.generar_promo',
      entidad: 'Cupon',
      despues: {
        tipo: TipoCupon.MES_GRATIS,
        prefijo: PREFIJO,
        cantidadTotal: datos.cantidadTotal,
        cantidadLote: datos.cantidadLote,
        creadosPrevios: datos.creadosPrevios,
        creadosEnLote: datos.creadosEnLote,
        creadosAcumulados: datos.creadosPrevios + datos.creadosEnLote,
        mesesGratis: datos.mesesGratis,
        usosPorCodigo: datos.usosPorCodigo,
        vigenteDesde: datos.vigenteDesde.toISOString(),
        vigenteHasta: datos.vigenteHasta.toISOString(),
        ...(datos.error ? { error: datos.error } : {}),
      },
    })
    return true
  } catch (error: unknown) {
    logger.error('cupones: no se pudo registrar la auditoría de la generación', {
      admin: actor.email,
      cantidadTotal: datos.cantidadTotal,
      creadosEnLote: datos.creadosEnLote,
      error,
    })
    return false
  }
}

/**
 * Genera un lote de códigos promocionales de meses gratis.
 *
 * La autorización se relee desde la base en cada llamada (`exigirAdmin`
 * acepta solo el rol ADMIN): que el moderador no vea el menú no alcanza,
 * porque la acción se puede invocar directo. La UI llama a esta acción de a
 * lotes de 200 para que una tanda grande no dependa de una sola conexión.
 */
export async function adminGenerarLoteCodigosPromo(
  entrada: DatosGeneracionCodigosPromo,
): Promise<EstadoGeneracionCodigosPromo> {
  const admin = await exigirAdmin()

  if (!admin.ok) {
    return { ok: false, error: admin.error, codigos: [] }
  }

  const validacion = esquemaGeneracion.safeParse(entrada)

  if (!validacion.success) {
    return {
      ok: false,
      error: validacion.error.issues[0]?.message ?? 'Revisá los datos ingresados.',
      codigos: [],
    }
  }

  const datos = validacion.data
  const vigenteDesde = new Date()
  const creados: string[] = []
  const vistos = new Set<string>()

  while (creados.length < datos.cantidadLote) {
    let creado = false

    for (let intento = 0; intento < INTENTOS_POR_CODIGO && !creado; intento += 1) {
      const codigo = codigoAleatorio()

      if (vistos.has(codigo)) continue
      vistos.add(codigo)

      const resultado = await crearCupon({
        codigo,
        tipo: TipoCupon.MES_GRATIS,
        valor: datos.mesesGratis,
        cupoMaximoUsos: datos.usosPorCodigo,
        vigenteDesde,
        vigenteHasta: datos.vigenteHasta,
        rubrosHabilitados: null,
        provinciasHabilitados: null,
        activo: true,
      })

      if (resultado.ok) {
        creados.push(codigo)
        creado = true
        break
      }

      // El índice único de `Cupon.codigo` es la red: si chocó, el código ya
      // existía y se prueba con otro. Cualquier otro error corta la tanda.
      if (resultado.code === ERROR_CODES.DUPLICADO) continue

      await auditarLote(admin.data, {
        cantidadTotal: datos.cantidadTotal,
        cantidadLote: datos.cantidadLote,
        creadosPrevios: datos.creadosPrevios,
        creadosEnLote: creados.length,
        mesesGratis: datos.mesesGratis,
        usosPorCodigo: datos.usosPorCodigo,
        vigenteDesde,
        vigenteHasta: datos.vigenteHasta,
        error: resultado.error,
      })

      return {
        ok: false,
        error: `${resultado.error} Se crearon ${creados.length} códigos en este lote.`,
        codigos: creados,
      }
    }

    if (!creado) {
      const error = 'No se pudo generar un código único después de varios intentos.'

      await auditarLote(admin.data, {
        cantidadTotal: datos.cantidadTotal,
        cantidadLote: datos.cantidadLote,
        creadosPrevios: datos.creadosPrevios,
        creadosEnLote: creados.length,
        mesesGratis: datos.mesesGratis,
        usosPorCodigo: datos.usosPorCodigo,
        vigenteDesde,
        vigenteHasta: datos.vigenteHasta,
        error,
      })

      return {
        ok: false,
        error: `${error} Se crearon ${creados.length} códigos en este lote.`,
        codigos: creados,
      }
    }
  }

  const auditado = await auditarLote(admin.data, {
    cantidadTotal: datos.cantidadTotal,
    cantidadLote: datos.cantidadLote,
    creadosPrevios: datos.creadosPrevios,
    creadosEnLote: creados.length,
    mesesGratis: datos.mesesGratis,
    usosPorCodigo: datos.usosPorCodigo,
    vigenteDesde,
    vigenteHasta: datos.vigenteHasta,
  })

  if (!auditado) {
    return {
      ok: false,
      error:
        'Los códigos se crearon, pero no se pudo registrar la auditoría de la generación.',
      codigos: creados,
    }
  }

  logger.info('admin: códigos promocionales generados', {
    admin: admin.data.email,
    cantidadTotal: datos.cantidadTotal,
    cantidadLote: datos.cantidadLote,
    creadosPrevios: datos.creadosPrevios,
    creadosEnLote: creados.length,
    mesesGratis: datos.mesesGratis,
    usosPorCodigo: datos.usosPorCodigo,
    vigenteHasta: datos.vigenteHasta.toISOString(),
  })

  return { ok: true, codigos: creados }
}
