'use client'

import { useState } from 'react'
import { formatArs } from '@/lib/dinero'
import { PRECIOS, calcularAhorroComision } from '@/lib/precios'

/**
 * Comparador de comisiones: 2 inputs → 20% vs $0
 * Reglas: no textos que inviten a clic, leyenda "Ejemplo ilustrativo con una comisión del 20%."
 */
export function ComparadorComisiones(): React.ReactElement {
  const [precio, setPrecio] = useState('')
  const [trabajos, setTrabajos] = useState('')

  const precioNum = Number(precio) || 0
  const trabajosNum = Number(trabajos) || 0
  const { comisionMensual, comisionAnual, ahorroMensual, ahorroAnual } = calcularAhorroComision(precioNum, trabajosNum)

  return (
    <div className="rounded-2xl border border-line bg-white p-6 sm:p-8 shadow-sm max-w-2xl mx-auto">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="block text-sm font-semibold text-ink">Precio por trabajo (ARS)</label>
          <input
            type="number"
            min="0"
            step="100"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
            className="mt-1 w-full campo px-4 py-3 text-lg font-medium"
            placeholder="Ej: 50000"
            aria-label="Precio por trabajo en pesos argentinos"
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-ink">Trabajos por mes</label>
          <input
            type="number"
            min="0"
            step="1"
            value={trabajos}
            onChange={(e) => setTrabajos(e.target.value)}
            className="mt-1 w-full campo px-4 py-3 text-lg font-medium"
            placeholder="Ej: 8"
            aria-label="Cantidad de trabajos por mes"
          />
        </div>
      </div>

      {precioNum > 0 && trabajosNum > 0 && (
        <div className="mt-6 rounded-xl bg-noa-blue/5 border border-noa-blue/20 p-5">
          <h3 className="font-bold text-ink">Resultado</h3>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 text-sm">
            <dt className="text-muted">Con app {Math.round(PRECIOS.comisionReferencia * 100)}% (mes)</dt>
            <dd className="font-bold text-red-600">{formatArs(comisionMensual)}</dd>
            <dt className="text-muted">Con app {Math.round(PRECIOS.comisionReferencia * 100)}% (año)</dt>
            <dd className="font-bold text-red-600">{formatArs(comisionAnual)}</dd>
            <dt className="text-muted">En PoliserviciosNOA (mes)</dt>
            <dd className="font-bold text-green-600">$0</dd>
            <dt className="text-muted">En PoliserviciosNOA (año)</dt>
            <dd className="font-bold text-green-600">$0</dd>
          </dl>
          <p className="mt-4 text-center text-lg font-extrabold text-noa-blue">
            Te ahorrás {formatArs(ahorroMensual)}/mes · {formatArs(ahorroAnual)}/año
          </p>
          <p className="mt-2 text-xs text-muted text-center">
            Ejemplo ilustrativo con una comisión del {Math.round(PRECIOS.comisionReferencia * 100)}%.
            Los valores reales dependen de cada plataforma.
          </p>
        </div>
      )}
    </div>
  )
}
