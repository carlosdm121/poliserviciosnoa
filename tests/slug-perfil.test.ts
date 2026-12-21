import { describe, expect, it } from 'vitest'

import { generarSlugPerfil } from '@/lib/constantes'
import {
  MAX_LARGO_SLUG_PERFIL,
  SLUG_PERFIL,
  esSegmentoPerfil,
  slugDisponible,
} from '@/lib/slug-perfil'

describe('SLUG_PERFIL', () => {
  it('acepta lo que genera generarSlugPerfil', () => {
    for (const nombre of ['Ana Pérez', 'Jorge Díaz', 'Ñandú Servicios', '123', '']) {
      expect(SLUG_PERFIL.test(generarSlugPerfil(nombre))).toBe(true)
    }
  })

  it('rechaza rutas de varios segmentos y la raíz', () => {
    expect(SLUG_PERFIL.test('')).toBe(false)
    expect(SLUG_PERFIL.test('ana-perez/otra')).toBe(false)
    expect(SLUG_PERFIL.test('buscar/ana-perez')).toBe(false)
  })
})

describe('esSegmentoPerfil', () => {
  it('rechaza rutas fijas de la app', () => {
    for (const ruta of [
      'buscar',
      'login',
      'registro',
      'panel',
      'admin',
      'p',
      'ayuda',
      'politica-de-pagos',
      'publica-tu-servicio',
      'dev-card-preview',
    ]) {
      expect(esSegmentoPerfil(ruta)).toBe(false)
    }
  })

  it('rechaza las provincias que parecen slugs de perfil', () => {
    for (const provincia of ['tucuman', 'salta', 'santiago-del-estero', 'catamarca', 'jujuy']) {
      expect(esSegmentoPerfil(provincia)).toBe(false)
    }
  })

  it('acepta nombres limpios y slugs viejos con sufijo', () => {
    expect(esSegmentoPerfil('ana-perez')).toBe(true)
    expect(esSegmentoPerfil('ana-perez-x7k2')).toBe(true)
  })
})

describe('slugDisponible', () => {
  it('usa el nombre limpio si está libre', () => {
    expect(slugDisponible('ana-perez', new Set())).toBe('ana-perez')
  })

  it('numera los homónimos sin letras al azar', () => {
    expect(slugDisponible('ana-perez', new Set(['ana-perez']))).toBe('ana-perez-2')
    expect(slugDisponible('ana-perez', new Set(['ana-perez', 'ana-perez-2']))).toBe('ana-perez-3')
  })

  it('no usa una ruta fija ni una provincia como slug', () => {
    expect(slugDisponible('buscar', new Set())).toBe('buscar-2')
    expect(slugDisponible('salta', new Set())).toBe('salta-2')
  })
})

describe('generarSlugPerfil', () => {
  it('limita el largo y no deja guion al final', () => {
    const slug = generarSlugPerfil('Palabra '.repeat(20))

    expect(slug.length).toBeLessThanOrEqual(MAX_LARGO_SLUG_PERFIL)
    expect(slug.endsWith('-')).toBe(false)
  })
})
