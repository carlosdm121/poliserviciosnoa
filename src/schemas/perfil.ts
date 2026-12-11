import { z } from 'zod'

import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'
import { validarCuit } from '@/lib/cuit'
import { MAXIMO_DESCRIPCION, revisarDescripcion } from '@/lib/texto-perfil'
import { capitalizarNombre } from '@/lib/nombres'

/**
 * Validación del formulario de perfil.
 *
 * El mismo schema se usa en el cliente y en el servidor. En el cliente para dar
 * el error junto al campo sin hacer un request; en el servidor porque el cliente
 * se puede manipular y esta es la única frontera real.
 *
 * Los schemas son perezosos en las reglas que necesitan consultar la base
 * (que el rubro exista, que la ciudad sea de esa provincia): eso no se puede
 * resolver con Zod solo. Se valida acá lo que es forma, y `services/perfil.ts`
 * revalida dentro de la transacción lo que es relaciones.
 */

/** Límites. Centralizados porque los usa la UI, el servidor y los tests. */
export const LIMITES_PERFIL = {
  rubros: 2,
  subcategorias: 4,
  ciudades: 8,
} as const

const id = z.string().min(1, 'Falta un dato del formulario.')

export const tipoPerfilSchema = z.enum(['PERSON', 'COMPANY'], {
  errorMap: () => ({ message: 'Elegí si sos una persona o una empresa.' }),
})

export const teamSizeSchema = z.enum(['T1_5', 'T6_20', 'T21_50', 'T50_PLUS'])

export const provinciaSchema = z.enum(
  PROVINCIAS_LISTA as unknown as [string, ...string[]],
  { errorMap: () => ({ message: 'Elegí una provincia.' }) },
)

/**
 * Descripción con el filtro de contacto externo.
 *
 * El error que devuelve dice qué sacar y dónde, no "texto inválido": el
 * profesional puede tener un texto perfectamente bueno con un teléfono de más.
 */
const descripcionSchema = z
  .string()
  .trim()
  .min(20, 'Contá un poco más: con 20 caracteres alcanza.')
  .max(MAXIMO_DESCRIPCION, `Escribí hasta ${MAXIMO_DESCRIPCION} caracteres.`)
  .superRefine((valor, ctx) => {
    const revision = revisarDescripcion(valor)

    if (!revision.ok && revision.detalle) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: revision.detalle })
    }
  })

/** Nombre a mostrar. Corto porque va en la card de búsqueda. */
const nombreMostrarSchema = z
  .string()
  .trim()
  .min(2, 'Escribí tu nombre.')
  .max(80, 'El nombre es demasiado largo.')
  .transform((valor) => capitalizarNombre(valor))

/** Dominio de cada red social y nombre para los mensajes de error. */
const REDES_SOCIALES = {
  facebook: { nombre: 'Facebook', dominio: 'facebook.com' },
  instagram: { nombre: 'Instagram', dominio: 'instagram.com' },
} as const

type RedSocial = keyof typeof REDES_SOCIALES

/**
 * URL de una red social, o `null` si no es del dominio que corresponde.
 *
 * Se usa al guardar y al renderizar: un dato editado a mano en la base no
 * puede terminar en un `href` con `javascript:`.
 */
export function urlRedSocial(
  valor: string | null | undefined,
  red: RedSocial,
): string | null {
  if (!valor) return null

  try {
    const url = new URL(valor.trim())
    const host = url.hostname.toLowerCase()
    const dominio = REDES_SOCIALES[red].dominio

    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
    if (host !== dominio && !host.endsWith(`.${dominio}`)) return null

    return url.toString()
  } catch {
    return null
  }
}

const redSocialSchema = (red: RedSocial) =>
  z
    .string()
    .trim()
    .max(300, 'El link es demasiado largo.')
    .refine(
      (valor) => valor === '' || urlRedSocial(valor, red) !== null,
      `Pegá el link completo de ${REDES_SOCIALES[red].nombre}.`,
    )
    .optional()

const cuitSchema = z
  .string()
  .trim()
  .superRefine((valor, ctx) => {
    const resultado = validarCuit(valor)

    if (!resultado.ok && resultado.error) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: resultado.error })
    }
  })

/** Datos de empresa. Todos opcionales: se piden solo si el tipo es COMPANY. */
const empresaSchema = z
  .object({
    // El formulario manda `companyName: ''` cuando el perfil es de persona; la
    // exigencia para empresas la aplica el `superRefine` de abajo.
    companyName: z.string().trim().max(120, 'La razón social es demasiado larga.').optional().transform((v) => (v ? capitalizarNombre(v) : v)),
    tradeName: z.string().trim().max(120).optional().transform((v) => (v ? capitalizarNombre(v) : v)),
    cuit: cuitSchema.optional().or(z.literal('')),
    teamSize: teamSizeSchema.optional(),
    yearFounded: z.coerce
      .number()
      .int()
      .min(1800, 'Ese año no existe.')
      .max(new Date().getFullYear(), 'No podés fundar una empresa en el futuro.')
      .optional(),
    website: z
      .string()
      .trim()
      .max(200)
      .regex(
        /^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#].*)?$/i,
        'Revisá el sitio web. Tiene que ser una dirección como empresa.com.ar',
      )
      .optional()
      .or(z.literal('')),
  })
  .strict()

/** Datos de la sección de ubicación y cobertura. */
const ubicacionSchema = z
  .object({
    province: provinciaSchema,
    baseCityId: id,
    /** Cubre toda la provincia: ignora la lista y usa la bandera. */
    coversWholeProvince: z.boolean().default(false),
    /** Provincias adicionales donde atiende, sin fijar ciudades. */
    otherProvinces: z.array(provinciaSchema).max(PROVINCIAS_LISTA.length).default([]),
    /** Ciudades de cobertura, aparte de la base. Máximo 8. */
    cityIds: z.array(id).max(LIMITES_PERFIL.ciudades, `Elegí hasta ${LIMITES_PERFIL.ciudades} ciudades.`).default([]),
  })
  .strict()

/** Rubros y subcategorías. */
const catalogoSchema = z
  .object({
    primaryCategoryId: z.string().min(1, 'Elegí tu rubro principal.'),
    secondaryCategoryId: id.optional().or(z.literal('')),
    subcategoryIds: z
      .array(id)
      .max(LIMITES_PERFIL.subcategorias, `Elegí hasta ${LIMITES_PERFIL.subcategorias} subcategorías.`)
      .default([]),
    /** Solo si algún rubro elegido exige matrícula. */
    licenseNumber: z.string().trim().max(60).optional(),
  })
  .strict()

/** Objeto completo del formulario, sin las reglas cruzadas que necesitan contexto. */
export const perfilBaseSchema = z
  .object({
    type: tipoPerfilSchema,
    name: nombreMostrarSchema,
    description: descripcionSchema,
    facebookUrl: redSocialSchema('facebook'),
    instagramUrl: redSocialSchema('instagram'),
    company: empresaSchema.default({}),
    ubicacion: ubicacionSchema,
    catalogo: catalogoSchema,
  })
  .strict()

/**
 * Reglas cruzadas del perfil: validaciones que comparan campos entre sí.
 *
 * El secundario tiene que ser distinto del principal. Sin esto, elegir el
 * mismo dos veces deja un perfil con un solo rubro y un contador que dice
 * 2/2, que no cuadra con nada. Las subcategorías no se repiten y la ciudad
 * base no se lista dos veces en la cobertura. Y si es empresa, hay que completar
 * lo mínimo: razón social y CUIT.
 */
export function reglasCruzadasPerfil(
  valor: z.infer<typeof perfilBaseSchema>,
  ctx: z.RefinementCtx,
): void {
  // El secundario tiene que ser distinto del principal. Sin esto, elegir el
  // mismo dos veces deja un perfil con un solo rubro y un contador que dice
  // 2/2, que no cuadra con nada.
  if (valor.catalogo.secondaryCategoryId === valor.catalogo.primaryCategoryId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['catalogo', 'secondaryCategoryId'],
      message: 'El rubro secundario tiene que ser distinto del principal.',
    })
  }

  // Sin las subcategorías duplicadas, el contador del panel miente y el
  // límite de 4 se puede gastar en la misma dos veces.
  const unicas = new Set(valor.catalogo.subcategoryIds)

  if (unicas.size !== valor.catalogo.subcategoryIds.length) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['catalogo', 'subcategoryIds'],
      message: 'Hay una subcategoría repetida.',
    })
  }

  // La ciudad base no hace falta repetirla en la cobertura.
  if (valor.ubicacion.cityIds.includes(valor.ubicacion.baseCityId)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['ubicacion', 'cityIds'],
      message: 'La ciudad base ya está cubierta. Sacala de la lista.',
    })
  }

  // Si el tipo es empresa, hay que completar lo mínimo de empresa.
  if (valor.type === 'COMPANY') {
    if (!valor.company.companyName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['company', 'companyName'],
        message: 'Escribí la razón social de la empresa.',
      })
    }

    if (!valor.company.cuit) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['company', 'cuit'],
        message: 'Escribí el CUIT de la empresa.',
      })
    }
  }
}

/** Objeto completo del formulario: forma + reglas cruzadas. */
export const perfilSchema = perfilBaseSchema.superRefine(reglasCruzadasPerfil)

export type PerfilInput = z.input<typeof perfilSchema>

/** Enum de provincia a partir de la constante, sin castear strings sueltos. */
export function esProvinciaValida(valor: string): boolean {
  return (PROVINCIAS_LISTA as readonly string[]).includes(valor)
}