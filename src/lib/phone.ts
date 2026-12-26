/**
 * Normalización de números de WhatsApp a E.164 canónico.
 *
 * Módulo sin dependencias, importable desde el cliente: el formulario muestra
 * el número ya normalizado mientras se escribe, y arrastrar Prisma o Zod al
 * bundle del cliente rompería el presupuesto de performance (ver D8).
 *
 * Formato de salida: 5493811234567
 *   54  país
 *   9   marca de móvil (los fijos no lo llevan)
 *   381 código de área
 *   1234567 número
 *
 * Argentina es ambigua: la misma persona escribe 3811234567, 543811234567,
 * 0381 15-1234567, +54 9 381 123-4567 o (381) 15-1234567. Sin normalizar, son
 * cinco cuentas distintas y el índice único de número no protege nada.
 *
 * El hash HMAC del número NO vive acá: necesita `node:crypto` y el pepper del
 * entorno. Está en `src/lib/hash.ts`, que sí es de servidor.
 */

/**
 * Códigos de área válidos de Argentina.
 *
 * El área puede tener 2 dígitos (CABA), 3 o 4; el número local completa los
 * 10 dígitos nacionales. Lista completa de la tabla de códigos de área.
 */
const CODIGOS_AREA = new Set([
  // 2 dígitos: CABA.
  '11',
  // 3 dígitos.
  '220', '221', '223', '230', '236', '237', '249', '260', '261', '263', '264',
  '266', '280', '291', '294', '297', '298', '299', '336', '341', '342', '343',
  '345', '348', '351', '353', '358', '362', '364', '370', '376', '379', '380',
  '381', '383', '385', '387', '388',
  // 4 dígitos.
  '2202', '2221', '2223', '2224', '2225', '2226', '2227', '2229', '2241',
  '2242', '2243', '2244', '2245', '2246', '2252', '2254', '2255', '2257',
  '2261', '2262', '2264', '2265', '2266', '2267', '2268', '2271', '2272',
  '2273', '2274', '2281', '2283', '2284', '2285', '2286', '2291', '2292',
  '2296', '2297', '2302', '2314', '2316', '2317', '2320', '2323', '2324',
  '2325', '2326', '2331', '2333', '2334', '2335', '2336', '2337', '2338',
  '2342', '2343', '2344', '2345', '2346', '2352', '2353', '2354', '2355',
  '2356', '2357', '2358', '2392', '2393', '2394', '2395', '2396', '2473',
  '2474', '2475', '2477', '2478', '2622', '2624', '2625', '2626', '2646',
  '2647', '2648', '2651', '2655', '2656', '2657', '2658', '2901', '2902',
  '2903', '2920', '2921', '2922', '2923', '2924', '2925', '2926', '2927',
  '2928', '2929', '2931', '2932', '2933', '2934', '2935', '2936', '2940',
  '2942', '2945', '2946', '2948', '2952', '2953', '2954', '2962', '2963',
  '2964', '2966', '2972', '2982', '2983', '3327', '3329', '3382', '3385',
  '3387', '3388', '3400', '3401', '3402', '3404', '3405', '3406', '3407',
  '3408', '3409', '3435', '3436', '3437', '3438', '3442', '3444', '3445',
  '3446', '3447', '3454', '3455', '3456', '3458', '3460', '3462', '3463',
  '3464', '3465', '3466', '3467', '3468', '3469', '3471', '3472', '3476',
  '3482', '3483', '3487', '3489', '3491', '3492', '3493', '3496', '3497',
  '3498', '3521', '3522', '3524', '3525', '3532', '3533', '3537', '3541',
  '3542', '3543', '3544', '3546', '3547', '3548', '3549', '3562', '3563',
  '3564', '3571', '3572', '3573', '3574', '3575', '3576', '3582', '3583',
  '3584', '3585', '3711', '3715', '3716', '3718', '3721', '3725', '3731',
  '3734', '3735', '3741', '3743', '3751', '3754', '3755', '3756', '3757',
  '3758', '3772', '3773', '3774', '3775', '3777', '3781', '3782', '3786',
  '3821', '3825', '3826', '3827', '3832', '3835', '3837', '3838', '3841',
  '3843', '3844', '3845', '3846', '3854', '3855', '3856', '3857', '3858',
  '3861', '3862', '3863', '3865', '3867', '3868', '3869', '3873', '3876',
  '3877', '3878', '3885', '3886', '3887', '3888', '3891', '3892', '3894',
])

const LARGOS_AREA = [2, 3, 4] as const

/**
 * Normaliza a E.164, o devuelve `null` si no es un móvil argentino plausible.
 *
 * `null` y no una excepción: el caller es un formulario, y "el usuario se
 * Tecleó mal el número" es un resultado esperado del flujo, no un error de
 * programa. Quien necesite mostrar un mensaje usa `explicarTelefonoInvalido`.
 */
export function normalizarWhatsapp(entrada: string): string | null {
  // Letras significan que el número no es un número. Un profesional que
  // escribe "381 4123456 Juan" quiere otra cosa y hay que preguntárselo, no
  // adivinar qué se quiso escribir. Espacios, guiones y paréntesis sí se
  // permiten: son formatos de escritura, no basura.
  if (/[A-Za-z]/.test(entrada)) return null

  let d = entrada.replace(/\D/g, '')

  if (d.length < 10) return null

  // Prefijo internacional 00.
  if (d.startsWith('00')) d = d.slice(2)

  // El 0 de trunk nunca viaja en formato internacional.
  if (d.startsWith('0')) d = d.slice(1)

  // Ya canónico.
  if (d.length === 13 && d.startsWith('549')) {
    return esNumeroLocalValido(d.slice(3)) ? d : null
  }

  // 54 + 10 dígitos: móvil sin el 9. Es la forma que entrega Meta a veces.
  if (d.length === 12 && d.startsWith('54')) {
    const resto = d.slice(2)
    return esNumeroLocalValido(resto) ? `549${resto}` : null
  }

  // 9 + 10 dígitos.
  if (d.length === 11 && d.startsWith('9')) {
    const resto = d.slice(1)
    return esNumeroLocalValido(resto) ? `549${resto}` : null
  }

  // "15" adelante del número local: 153814123456. El 15 fue el prefijo móvil
  // histórico y hoy está prohibido, pero la gente lo sigue escribiendo.
  if (d.length === 12 && d.startsWith('15')) {
    const resto = d.slice(2)
    return esNumeroLocalValido(resto) ? `549${resto}` : null
  }

  // Área y "15" en el medio: 381154123456, 111541234567, 232015123456.
  // Es la forma más común cuando el número viene de un contacto guardado,
  // porque muchos teléfonos siguen guardando el 15.
  if (d.length === 12) {
    const nacional = quitarQuince(d)
    return nacional ? `549${nacional}` : null
  }

  // Número nacional de 10 dígitos: área (2, 3 o 4) + local.
  if (d.length === 10) {
    return esNumeroLocalValido(d) ? `549${d}` : null
  }

  // Cualquier otra longitud es un error de tipeo o un número de otro país.
  return null
}

/**
 * Quita el "15" móvil que va entre el área y el número local.
 *
 * El área puede ser de 2, 3 o 4 dígitos, así que no se puede asumir una
 * posición fija para el 15.
 */
function quitarQuince(d: string): string | null {
  for (const largo of LARGOS_AREA) {
    if (d.slice(largo, largo + 2) !== '15') continue

    const nacional = d.slice(0, largo) + d.slice(largo + 2)
    if (esNumeroLocalValido(nacional)) return nacional
  }

  return null
}

/**
 * Devuelve el código de área válido que encabeza un número nacional de 10
 * dígitos, o `null` si el área no existe o el número local empieza por 0.
 */
function areaNacional(nacional: string): string | null {
  for (const largo of LARGOS_AREA) {
    const area = nacional.slice(0, largo)
    const numero = nacional.slice(largo)

    if (CODIGOS_AREA.has(area) && !numero.startsWith('0')) return area
  }

  return null
}

/**
 * Valida código de área y número local.
 *
 * El código de área se contrasta contra la lista real de Argentina porque sin
 * ese chequeo un fijo de Buenos Aires ("1141234567") se cuela como si fuera
 * un móvil de un área inexistente (114).
 *
 * Lo que NO se puede distinguir sin libphonenumber-js es un fijo de 7 dígitos
 * que comparte prefijo con un móvil (381 4xxxxxx). El prompt exige aceptar
 * "381 4123456" como válido, así que no se filtra por prefijo de suscriptor.
 * El filtro real de fijos es que el contacto es por WhatsApp: si ese número
 * no tiene WhatsApp, el profesional se queda sin verificar y lo ve en pantalla.
 */
function esNumeroLocalValido(nacional: string): boolean {
  return nacional.length === 10 && areaNacional(nacional) !== null
}

/**
 * Variantes con las que puede aparecer el mismo número.
 *
 * Meta entrega a veces el remitente con el 9 (5493811234567) y a veces sin él
 * (543811234567), según cómo el número quedó registrado en la cuenta. Comparar
 * solo contra una de las dos formas hace que la verificación falle con el
 * mismo número, y el profesional no entiende por qué.
 *
 * Se comparan SIEMPRE contra estas variantes, nunca contra el E.164 pelado.
 */
export function variantesTelefono(e164: string): string[] {
  const variantes = new Set<string>([e164])

  if (e164.startsWith('549') && e164.length === 13) {
    variantes.add(`54${e164.slice(3)}`)
  } else if (e164.startsWith('54') && e164.length === 12) {
    variantes.add(`549${e164.slice(2)}`)
  }

  return [...variantes]
}

/** ¿Son el mismo número, más allá del 9? */
export function mismoTelefono(a: string, b: string): boolean {
  const variantes = variantesTelefono(a)
  return variantesTelefono(b).some((v) => variantes.includes(v))
}

/** Separa prefijo, área y número local de un E.164 argentino. */
function partirE164(e164: string): { prefijo: string; area: string; numero: string } | null {
  let prefijo = '+'
  let nacional = ''

  if (e164.length === 13 && e164.startsWith('549')) {
    prefijo = '+54 9'
    nacional = e164.slice(3)
  } else if (e164.length === 12 && e164.startsWith('54')) {
    prefijo = '+54'
    nacional = e164.slice(2)
  }

  if (nacional.length !== 10) return null

  const area = areaNacional(nacional)
  if (!area) return null

  return { prefijo, area, numero: nacional.slice(area.length) }
}

/** Formato legible: +54 9 381 412-3456. Solo para mostrar. */
export function formatearWhatsapp(e164: string): string {
  const partes = partirE164(e164)
  if (!partes) return `+${e164}`

  const { prefijo, area, numero } = partes
  const corte = numero.length - 4
  return `${prefijo} ${area} ${numero.slice(0, corte)}-${numero.slice(corte)}`
}

/**
 * Versión enmascarada para la UI y los logs: +54 9 381 ***-**56.
 *
 * El logger redacciona los campos marcados como sensibles, pero un teléfono que
 * aparece dentro de un mensaje libre (un `details` de un error de Meta, por
 * ejemplo) no pasa por ninguna clave conocida. Enmascarar en el punto de
 * lectura evita tener que confiar en que alguien se acuerde de hacerlo.
 */
export function enmascararTelefono(e164: string): string {
  if (e164.length < 4) return '***'

  const ultimos = e164.slice(-2)
  const partes = partirE164(e164)
  const base = partes ? `${partes.prefijo} ${partes.area}` : `+${e164.slice(0, 3)}`

  return `${base} ***-**${ultimos}`
}

/**
 * Explica por qué un número fue rechazado, en palabras que el usuario entienda.
 *
 * El formulario no puede decir "E.164 inválido": el usuario no sabe qué es eso.
 */
export function explicarTelefonoInvalido(entrada: string): string {
  const digitos = entrada.replace(/\D/g, '')

  if (digitos.length === 0) {
    return 'Escribí tu número de WhatsApp, sin espacios ni signos.'
  }

  if (digitos.length < 10) {
    return 'Ese número está incompleto. Cargalo como 3814123456.'
  }

  return 'Ese número no parece un celular de Argentina. Revisá el código de área.'
}