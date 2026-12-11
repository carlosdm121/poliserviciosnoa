import { describe, expect, it } from 'vitest'
import { capitalizarNombre, capitalizarOraciones } from '@/lib/nombres'

describe('capitalizarNombre', () => {
  it('capitaliza nombre simple (sin agregar acentos que no estén)', () => {
    expect(capitalizarNombre('juan perez')).toBe('Juan Perez')
  })

  it('respeta partículas en minúscula (no al inicio)', () => {
    expect(capitalizarNombre('maría de los ángeles pérez-gómez')).toBe('María de los Ángeles Pérez-Gómez')
    expect(capitalizarNombre('juan del mar')).toBe('Juan del Mar')
    expect(capitalizarNombre('ana de la cruz')).toBe('Ana de la Cruz')
    expect(capitalizarNombre('luis y compañía')).toBe('Luis y Compañía')
  })

  it('capitaliza primera palabra aunque sea partícula', () => {
    expect(capitalizarNombre('de la cruz juan')).toBe('De la Cruz Juan')
  })

  it('maneja apellidos compuestos con guion', () => {
    expect(capitalizarNombre('pérez-gómez maría')).toBe('Pérez-Gómez María')
    expect(capitalizarNombre('garcía-lópez juan carlos')).toBe('García-López Juan Carlos')
  })

  it('mantiene siglas conocidas en mayúscula', () => {
    expect(capitalizarNombre('cbc instructor juan')).toBe('CBC Instructor Juan')
    expect(capitalizarNombre('dj perez maría')).toBe('DJ Perez María')
    expect(capitalizarNombre('cuit 20-12345678-9')).toBe('CUIT 20-12345678-9')
  })

  it('maneja cadenas vacías y solo espacios', () => {
    expect(capitalizarNombre('')).toBe('')
    expect(capitalizarNombre('   ')).toBe('')
  })

  it('normaliza espacios múltiples', () => {
    expect(capitalizarNombre('juan   perez')).toBe('Juan Perez')
  })

  it('capitaliza cada palabra en nombres compuestos sin guion', () => {
    expect(capitalizarNombre('maría josé garcía')).toBe('María José García')
    expect(capitalizarNombre('juan carlos rodríguez')).toBe('Juan Carlos Rodríguez')
  })

  it('preserva acentos que ya vienen en el input', () => {
    expect(capitalizarNombre('maría pérez')).toBe('María Pérez')
    expect(capitalizarNombre('josé garcía')).toBe('José García')
  })
})

describe('capitalizarOraciones', () => {
  it('capitaliza primera letra de cada oración (no agrega acentos)', () => {
    expect(capitalizarOraciones('hola. ¿cómo estás? bien.')).toBe('Hola. ¿cómo estás? Bien.')
  })

  it('no rompe siglas', () => {
    expect(capitalizarOraciones('el CBC es importante. el DJ llegó.')).toBe('El CBC es importante. El DJ llegó.')
  })

  it('maneja texto vacío', () => {
    expect(capitalizarOraciones('')).toBe('')
    expect(capitalizarOraciones('   ')).toBe('')
  })
})