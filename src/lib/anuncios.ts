/**
 * Configuración de Google AdSense.
 *
 * Los anuncios están APAGADOS por defecto. Se activan solo cuando:
 * - NEXT_PUBLIC_ADS_ACTIVO="true"
 * - NEXT_PUBLIC_ADSENSE_CLIENT empieza con "ca-pub-"
 *
 * NO pongas valores reales en .env.example ni en el repo.
 * Daniel los configura en Vercel cuando tenga la cuenta aprobada.
 */

export const ANUNCIOS = {
  /** "true" | "false" — activar/desactivar globalmente */
  activo: process.env.NEXT_PUBLIC_ADS_ACTIVO === 'true',
  /** ca-pub-XXXXXXXXXXXXXXXX — vacío hasta tener cuenta aprobada */
  cliente: process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '',
} as const

/** True solo si AdSense está completamente configurado y activo */
export function anunciosHabilitados(): boolean {
  return ANUNCIOS.activo && ANUNCIOS.cliente.startsWith('ca-pub-')
}

/** Slots de anuncios — valores reales los pone Daniel en Vercel cuando tenga la cuenta */
export const SLOTS_ANUNCIOS = {
  /** Home: después de "Cómo funciona" */
  homeDespuesComoFunciona: process.env.NEXT_PUBLIC_ADSLOT_HOME_DESPUES_COMO_FUNCIONA ?? '',
  /** Buscar/provincia/rubro: después del resultado 6 */
  buscarDespuesResultado6: process.env.NEXT_PUBLIC_ADSLOT_BUSCAR_DESPUES_RESULTADO_6 ?? '',
  /** Buscar/provincia/rubro: al final de la lista */
  buscarFinalLista: process.env.NEXT_PUBLIC_ADSLOT_BUSCAR_FINAL_LISTA ?? '',
  /** Perfil público: debajo de la galería */
  perfilFinal: process.env.NEXT_PUBLIC_ADSLOT_PERFIL_FINAL ?? '',
} as const

/** Verifica si un slot tiene ID configurado */
export function slotConfigurado(slot: keyof typeof SLOTS_ANUNCIOS): boolean {
  return SLOTS_ANUNCIOS[slot].length > 0
}