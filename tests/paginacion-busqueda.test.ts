import { describe, expect, it } from 'vitest'

import { paginasParaMostrar } from '@/components/busqueda/ResultadosBusqueda'

describe('paginasParaMostrar', () => {
  it('con pocas páginas muestra todos los números', () => {
    expect(paginasParaMostrar(1, 1)).toEqual([1])
    expect(paginasParaMostrar(2, 5)).toEqual([1, 2, 3, 4, 5])
    expect(paginasParaMostrar(4, 7)).toEqual([1, 2, 3, 4, 5, 6, 7])
  })

  it('con muchas páginas muestra primera, última y ventana actual', () => {
    expect(paginasParaMostrar(1, 20)).toEqual([1, 2, '…', 20])
    expect(paginasParaMostrar(10, 20)).toEqual([1, '…', 9, 10, 11, '…', 20])
    expect(paginasParaMostrar(20, 20)).toEqual([1, '…', 19, 20])
    expect(paginasParaMostrar(3, 8)).toEqual([1, 2, 3, 4, '…', 8])
  })
})
