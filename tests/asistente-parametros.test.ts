/**
 * Parámetros del asistente.
 *
 * El chat manda el último rubro y provincia para que "en Salta" después de
 * "busco un plomero" no pierda el hilo. Estas funciones son puras: validan lo
 * que llega del cliente y deciden qué gana cuando el mensaje y el contexto
 * dicen cosas distintas.
 */

import { describe, expect, it } from 'vitest'

import { extraerParametros, leerContexto, leerMensaje } from '@/lib/asistente'
import { sugerirRubros } from '@/lib/catalogo'

describe('extraerParametros', () => {
  it('detecta rubro, provincia y cantidad en una frase completa', () => {
    const params = extraerParametros('Necesito un plomero en Salta capital')

    expect(params.rubro).toBe('plomeria')
    expect(params.provincia).toBe('SALTA')
    expect(params.limite).toBeUndefined()
  })

  it('conserva el rubro del contexto cuando el mensaje no lo repite', () => {
    const params = extraerParametros('en Salta', { rubro: 'plomeria' })

    expect(params.rubro).toBe('plomeria')
    expect(params.provincia).toBe('SALTA')
  })

  it('deja que el mensaje cambie el rubro del contexto', () => {
    const params = extraerParametros('mejor un electricista', { rubro: 'plomeria' })

    expect(params.rubro).toBe('electricidad')
  })

  it('detecta el límite pedido', () => {
    expect(extraerParametros('Necesito 2 profesionales').limite).toBe(2)
  })
})

describe('leerContexto', () => {
  it('conserva rubro y provincia válidos', () => {
    expect(leerContexto({ rubro: 'plomeria', provincia: 'SALTA' })).toEqual({
      rubro: 'plomeria',
      provincia: 'SALTA',
    })
  })

  it('descarta valores inventados', () => {
    expect(leerContexto({ rubro: 'inventado', provincia: 'MARTE' })).toEqual({})
  })

  it('tolera cualquier cosa que no sea un objeto', () => {
    expect(leerContexto(null)).toEqual({})
    expect(leerContexto('plomeria')).toEqual({})
    expect(leerContexto({ rubro: 42, provincia: ['SALTA'] })).toEqual({})
  })
})

describe('leerMensaje', () => {
  it('recorta y acepta hasta 500 caracteres', () => {
    expect(leerMensaje('  hola  ')).toBe('hola')
    expect(leerMensaje('a'.repeat(500))).toBe('a'.repeat(500))
  })

  it('rechaza vacío, no-string y más de 500 caracteres', () => {
    expect(leerMensaje('   ')).toBeUndefined()
    expect(leerMensaje(42)).toBeUndefined()
    expect(leerMensaje('a'.repeat(501))).toBeUndefined()
  })
})

describe('sugerirRubros', () => {
  it('sugiere rubros comunes cuando el mensaje no nombra ninguno', () => {
    expect(sugerirRubros('Necesito ayuda con algo de mi casa').map((r) => r.slug)).toEqual([
      'plomeria',
      'electricidad',
      'gas-matriculado',
      'limpieza',
    ])
  })

  it('sugiere el rubro cuyo nombre aparece en el mensaje', () => {
    expect(sugerirRubros('Busco una niñera')).toEqual([
      { slug: 'nineras', nombre: 'Niñeras' },
    ])
  })

  it('respeta el máximo pedido', () => {
    expect(sugerirRubros('Necesito ayuda', 2)).toHaveLength(2)
  })
})
