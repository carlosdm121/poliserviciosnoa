/**
 * Rutas que no llevan el navegador móvil global (cabecera azul + barra
 * inferior): son flujos de trabajo o de ingreso donde ese marco estorba.
 * En esas rutas el Header global se sigue mostrando en móvil como siempre.
 */
const RUTAS_SIN_NAVEGADOR_MOVIL = [
  '/panel',
  '/admin',
  '/login',
  '/registro',
  '/verificar-whatsapp',
  '/invitacion',
  '/no-autorizado',
  '/dev-card-preview',
] as const

export function rutaSinNavegadorMovil(pathname: string | null): boolean {
  if (!pathname) return false
  return RUTAS_SIN_NAVEGADOR_MOVIL.some(
    (ruta) => pathname === ruta || pathname.startsWith(`${ruta}/`),
  )
}
