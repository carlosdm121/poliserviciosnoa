'use client'

import { cn } from '@/lib/cn'

type DiaEvolucion = {
  fecha: string
  visitas: number
  clics: number
}

/**
 * Gráfico de barras de la evolución semanal.
 *
 * Siete barras, una por cada uno de los últimos 7 días. La altura es
 * proporcional al día con más actividad de esa semana. Sin librerías: es
 * puro Tailwind y un cálculo de porcentaje.
 *
 * Los días se muestran abreviados (lun, mar, ...) para que quepan en móvil.
 */
export function GraficoSemanal({
  evolucion,
  maximo,
}: {
  evolucion: DiaEvolucion[]
  maximo: number
}): React.ReactElement {
  const DIAS_SEMANA = ['dom', 'lun', 'mar', 'mie', 'jue', 'vie', 'sab']

  const fechaDesdeISO = (iso: string): Date => new Date(`${iso}T00:00:00Z`)

  const diaSemana = (iso: string): string => {
    const indice = fechaDesdeISO(iso).getUTCDay()
    const nombre = DIAS_SEMANA[indice]
    return nombre ?? 'dom'
  }

  // Mínimo visible del 4%: una barra de altura cero parece un error de carga.
  const alturaBarra = (valor: number): string => {
    if (maximo === 0) return '0%'
    return `${Math.max((valor / maximo) * 100, 4)}%`
  }

  return (
    <section className="tarjeta p-5 sm:p-6">
      <h2 className="text-xl font-extrabold text-ink">Evolución semanal</h2>
      <p className="mt-1 text-sm text-muted">Visitas y clics a WhatsApp de los últimos 7 días.</p>

      <div role="img" aria-label="Evolución semanal de visitas y clics" className="mt-5">
        <div className="flex h-40 items-end gap-2 sm:gap-3">
          {evolucion.map((dia) => {
            const total = dia.visitas + dia.clics

            return (
              <div key={dia.fecha} className="flex h-full w-full flex-col justify-end">
                <div
                  className={cn(
                    'w-full rounded-t-lg bg-noa-blue transition-all duration-300',
                    total === 0 && 'opacity-30',
                  )}
                  style={{ height: alturaBarra(total) }}
                  title={`${dia.visitas} visitas · ${dia.clics} clics`}
                />
              </div>
            )
          })}
        </div>

        <div className="mt-2 flex gap-2 sm:gap-3">
          {evolucion.map((dia) => (
            <div key={dia.fecha} className="w-full text-center">
              <span className="block text-[10px] font-semibold uppercase text-muted">
                {diaSemana(dia.fecha)}
              </span>
              <span className="block text-[10px] text-muted">{dia.visitas + dia.clics}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-3 flex justify-between text-xs text-muted">
        <span>Más viejo</span>
        <span>Más nuevo</span>
      </div>

      {maximo === 0 && (
        <p className="mt-4 text-center text-sm text-muted">Sin actividad registrada todavía.</p>
      )}
    </section>
  )
}
