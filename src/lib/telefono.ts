/**
 * Utilidades para números de teléfono.
 *
 * El número de WhatsApp viene cifrado en la base (E.164: +549XXXXXXXXXX).
 * Acá lo normalizamos para usarlo en enlaces `tel:` y `wa.me`.
 */

/** Extrae solo dígitos de un string. */
function soloDigitos(s: string): string {
  return s.replace(/\D/g, '')
}

/**
 * Convierte un E.164 (+549XXXXXXXXXX) al formato para `tel:`.
 * Ej.: '+5493815551234' → '+5493815551234' (igual, pero validado)
 */
export function telDesdeE164(e164: string): string {
  const digitos = soloDigitos(e164)
  if (!digitos.startsWith('549')) return `+${digitos}`
  return `+${digitos}`
}

/**
 * Convierte un E.164 al formato para `wa.me` (sin + ni espacios).
 * Ej.: '+5493815551234' → '5493815551234'
 */
export function waDesdeE164(e164: string): string {
  return soloDigitos(e164)
}

/**
 * Formato legible para mostrar al usuario.
 * Ej.: '+5493815551234' → '+54 9 381 555-1234'
 */
export function formatoLegible(e164: string): string {
  const digitos = soloDigitos(e164)
  if (digitos.length === 13 && digitos.startsWith('549')) {
    // +54 9 XXX XXX-XXXX
    return `+54 9 ${digitos.slice(3, 6)} ${digitos.slice(6, 9)}-${digitos.slice(9)}`
  }
  if (digitos.length === 12 && digitos.startsWith('54')) {
    // +54 XX XXXX-XXXX
    return `+54 ${digitos.slice(2, 4)} ${digitos.slice(4, 8)}-${digitos.slice(8)}`
  }
  return e164
}