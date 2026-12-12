/**
 * A dónde llevar al profesional para que lea el mail de verificación.
 *
 * En el celular se intenta abrir la app del proveedor: en Android con un
 * `intent://` que trae el webmail como respaldo, y en iOS con el esquema
 * privado de la app. Si la app no está instalada, `aperturaCorreo` devuelve
 * el webmail de siempre. Para dominios desconocidos queda `mailto:`, que abre
 * la app de correo por defecto del dispositivo.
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

/**
 * App de correo de cada proveedor.
 *
 * `android` es el paquete y `ios` el esquema, sin `://`. iCloud no tiene app
 * en Android: ahí solo se intenta en iPhone, con la app Mail del sistema.
 */
type AppCorreo = { android?: string; ios: string }

const APP_POR_DOMINIO: Readonly<Record<string, AppCorreo>> = {
  'gmail.com': { android: 'com.google.android.gm', ios: 'googlegmail' },
  'googlemail.com': { android: 'com.google.android.gm', ios: 'googlegmail' },
  'outlook.com': { android: 'com.microsoft.office.outlook', ios: 'ms-outlook' },
  'outlook.com.ar': { android: 'com.microsoft.office.outlook', ios: 'ms-outlook' },
  'hotmail.com': { android: 'com.microsoft.office.outlook', ios: 'ms-outlook' },
  'hotmail.com.ar': { android: 'com.microsoft.office.outlook', ios: 'ms-outlook' },
  'live.com': { android: 'com.microsoft.office.outlook', ios: 'ms-outlook' },
  'msn.com': { android: 'com.microsoft.office.outlook', ios: 'ms-outlook' },
  'yahoo.com': { android: 'com.yahoo.mobile.client.android.mail', ios: 'ymail' },
  'yahoo.com.ar': { android: 'com.yahoo.mobile.client.android.mail', ios: 'ymail' },
  'yahoo.es': { android: 'com.yahoo.mobile.client.android.mail', ios: 'ymail' },
  'icloud.com': { ios: 'message' },
  'me.com': { ios: 'message' },
  'mac.com': { ios: 'message' },
}

export type AperturaCorreo = {
  /** URL del `href`: intenta la app primero si el dispositivo lo permite. */
  href: string
  /** `true` cuando hay que vigilar si la app abrió y, si no, ir al respaldo. */
  intentaApp: boolean
  /** A dónde ir si la app no está instalada. */
  respaldo: string
}

/** App del dominio, o `null` si no hay una conocida. */
function appDeCorreo(email: string): AppCorreo | null {
  const dominio = email.trim().toLowerCase().split('@').pop() ?? ''

  if (dominio.startsWith('live.')) return APP_POR_DOMINIO['live.com'] ?? null

  return APP_POR_DOMINIO[dominio] ?? null
}

/**
 * Enlace "Abrir mi correo" adaptado al dispositivo.
 *
 * `userAgent` se pasa desde el cliente; el SSR puede usar `urlAbrirCorreo`
 * como href inicial porque el webmail funciona en todos lados.
 *
 * En iOS no hay respaldo automático: si el esquema no resuelve, Safari se
 * queda en la página. Por eso `intentaApp` le dice a la UI que arme un
 * temporizador y caiga a `respaldo`. En Android el intent ya trae
 * `S.browser_fallback_url`, pero el temporizador también sirve para los
 * navegadores que ignoran el esquema.
 */
export function aperturaCorreo(email: string, userAgent: string): AperturaCorreo {
  const respaldo = urlAbrirCorreo(email)
  const app = appDeCorreo(email)

  if (!app || respaldo === 'mailto:') {
    return { href: respaldo, intentaApp: false, respaldo }
  }

  const esAndroid = /android/i.test(userAgent)
  // iPadOS 13+ se presenta como Macintosh; el `Mobile/` lo delata.
  const esIOS =
    /iphone|ipad|ipod/i.test(userAgent) ||
    (/macintosh/i.test(userAgent) && /mobile\//i.test(userAgent))

  if (esAndroid && app.android) {
    const href =
      `intent://#Intent;package=${app.android};scheme=${app.ios};` +
      `S.browser_fallback_url=${encodeURIComponent(respaldo)};end`

    return { href, intentaApp: true, respaldo }
  }

  if (esIOS) {
    return { href: `${app.ios}://`, intentaApp: true, respaldo }
  }

  return { href: respaldo, intentaApp: false, respaldo }
}
