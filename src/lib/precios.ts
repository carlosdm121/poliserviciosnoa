/**
 * Configuración de precios y promociones.
 *
 * Única fuente de verdad para montos, fechas e interruptores.
 * Los componentes NO deben tener números hardcodeados.
 */

export const PRECIOS = {
  /** Plan Destacado: $15.000/mes */
  destacado: {
    monto: 15_000,
    moneda: 'ARS',
    activo: true,
  },

  /** Promoción "Socios fundadores": gratis hasta fecha */
  promoFundador: {
    /** Fecha fin de la promo (YYYY-MM-DD). Cambiar al lanzar. */
    fin: '2025-12-31',
    /** Texto visible en UI */
    texto: 'Gratis hasta el {finPromoFundador}',
  },

  /** Comisión de referencia para el comparador (20%) */
  comisionReferencia: 0.20,
} as const;

/** Devuelve true si la promo de fundadores está vigente */
export function promoFundadorVigente(): boolean {
  const fin = new Date(PRECIOS.promoFundador.fin + 'T23:59:59')
  return new Date() <= fin
}

/** Días restantes de la promo de fundadores (>= 0) */
export function diasPromoFundador(): number {
  const fin = new Date(PRECIOS.promoFundador.fin + 'T23:59:59')
  const ahora = new Date()
  const diff = fin.getTime() - ahora.getTime()
  const dias = Math.ceil(diff / (1000 * 60 * 60 * 24))
  return Math.max(0, dias)
}

/** Formatea fecha para UI (dd/mm/aaaa) */
export function formatearFinPromo(): string {
  const fin = new Date(PRECIOS.promoFundador.fin)
  const dia = String(fin.getDate()).padStart(2, '0')
  const mes = String(fin.getMonth() + 1).padStart(2, '0')
  return `${dia}/${mes}/${fin.getFullYear()}`
}

/** Calcula ahorro vs comisión del 20% */
export function calcularAhorroComision(precioPorTrabajo: number, trabajosPorMes: number): {
  comisionMensual: number
  comisionAnual: number
  ahorroMensual: number
  ahorroAnual: number
} {
  const ingresoMensual = precioPorTrabajo * trabajosPorMes
  const comisionMensual = ingresoMensual * PRECIOS.comisionReferencia
  return {
    comisionMensual,
    comisionAnual: comisionMensual * 12,
    ahorroMensual: comisionMensual,
    ahorroAnual: comisionMensual * 12,
  }
}