import { describe, expect, it } from 'vitest'

import { finDeMesArgentina, ultimoDiaDelMesArgentina } from '@/lib/fechas'

describe('finDeMesArgentina', () => {
  it('vence el 1 del mes siguiente a las 00:00 en Argentina (03:00 UTC)', () => {
    const fin = finDeMesArgentina(new Date('2026-12-15T12:00:00Z'))

    expect(fin.toISOString()).toBe('2027-01-01T03:00:00.000Z')
  })

  it('sigue vigente el último día del mes a las 23:59 hora argentina', () => {
    const ahora = new Date('2026-12-31T23:59:00-03:00')

    expect(finDeMesArgentina(ahora).toISOString()).toBe('2027-01-01T03:00:00.000Z')
    expect(finDeMesArgentina(ahora) > ahora).toBe(true)
  })

  it('en febrero de un año bisiesto vence el 1 de marzo', () => {
    expect(finDeMesArgentina(new Date('2028-02-10T12:00:00Z')).toISOString()).toBe(
      '2028-03-01T03:00:00.000Z',
    )
  })

  it('respetan el huso argentino y no el día UTC', () => {
    // 2026-12-01 02:00 UTC todavía es 30 de noviembre en Argentina.
    expect(finDeMesArgentina(new Date('2026-12-01T02:00:00Z')).toISOString()).toBe(
      '2026-12-01T03:00:00.000Z',
    )
  })
})

describe('ultimoDiaDelMesArgentina', () => {
  it('devuelve el último día calendario del mes en Argentina', () => {
    expect(ultimoDiaDelMesArgentina(new Date('2026-12-15T12:00:00Z')).toISOString()).toBe(
      '2026-12-31T00:00:00.000Z',
    )
  })

  it('no se corre de mes cuando en UTC ya cambió el día', () => {
    expect(ultimoDiaDelMesArgentina(new Date('2026-12-01T02:00:00Z')).toISOString()).toBe(
      '2026-11-30T00:00:00.000Z',
    )
  })

  it('en febrero bisiesto devuelve el 29', () => {
    expect(ultimoDiaDelMesArgentina(new Date('2028-02-10T12:00:00Z')).toISOString()).toBe(
      '2028-02-29T00:00:00.000Z',
    )
  })
})
