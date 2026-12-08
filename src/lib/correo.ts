/**
 * A dónde llevar al profesional para que lea el mail de verificación.
 *
 * No hay una forma fiable de abrir la app de Gmail (ni la de Outlook) desde
 * una página web: los esquemas `googlegmail://` son privados de Android y en
 * iOS no abren nada. Lo que sí funciona en cualquier dispositivo es el
 * webmail del dominio del usuario, que en el celular redirige a la app si
 * está instalada. Para dominios desconocidos queda `mailto:`, que abre la
 * app de correo por defecto del dispositivo.
 */

/** Webmail por dominio. Solo los proveedores grandes: para el resto, `mailto:`. */
const WEBMAIL_POR_DOMINIO: Readonly<Record<string, string>> = {
  'gmail.com': 'https://mail.google.com/',
  'googlemail.com': 'https://mail.google.com/',
  'outlook.com': 'https://outlook.live.com/mail/0/',
  'outlook.com.ar': 'https://outlook.live.com/mail/0/',
  'hotmail.com': 'https://outlook.live.com/mail/0/',
  'hotmail.com.ar': 'https://outlook.live.com/mail/0/',
  'live.com': 'https://outlook.live.com/mail/0/',
  'msn.com': 'https://outlook.live.com/mail/0/',
  'yahoo.com': 'https://mail.yahoo.com/',
  'yahoo.com.ar': 'https://mail.yahoo.com/',
  'yahoo.es': 'https://mail.yahoo.com/',
  'icloud.com': 'https://www.icloud.com/mail/',
  'me.com': 'https://www.icloud.com/mail/',
  'mac.com': 'https://www.icloud.com/mail/',
}

/**
 * URL para abrir el correo del usuario según el dominio de su email.
 *
 * Los subdominios de Live (`live.com.ar`, `live.ca`, ...) van al webmail de
 * Outlook sin enumerarlos: Microsoft los atiende en el mismo servicio.
 */
export function urlAbrirCorreo(email: string): string {
  const dominio = email.trim().toLowerCase().split('@').pop() ?? ''

  if (dominio.startsWith('live.')) return 'https://outlook.live.com/mail/0/'

  return WEBMAIL_POR_DOMINIO[dominio] ?? 'mailto:'
}
