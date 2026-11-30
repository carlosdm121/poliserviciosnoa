import type { ReactNode } from 'react'

import { cn } from '@/lib/cn'

/**
 * Encabezado de sección: etiqueta pequeña azul arriba y título grande abajo.
 *
 * El título es `h2` por defecto; una página que necesite `h1` pasa `como="h1"`.
 */

type Props = {
  etiqueta: string
  titulo: ReactNode
  id?: string
  como?: 'h1' | 'h2' | 'h3'
  className?: string
  classNameTitulo?: string
}

export function SectionTitle({
  etiqueta,
  titulo,
  id,
  como: Etiqueta = 'h2',
  className,
  classNameTitulo,
}: Props): React.ReactElement {
  return (
    <div className={className}>
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-noa-blue">{etiqueta}</p>
      <Etiqueta
        id={id}
        className={cn('mt-2 text-title font-extrabold tracking-tight text-ink', classNameTitulo)}
      >
        {titulo}
      </Etiqueta>
    </div>
  )
}
