import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

/**
 * Tarjeta del sistema: radio 20px, borde azul claro y sombra suave.
 *
 * `as` permite conservar la semántica del contenedor (article, li, section)
 * sin duplicar clases.
 */

type Etiqueta = 'div' | 'article' | 'section' | 'li'

type Props = HTMLAttributes<HTMLElement> & {
  as?: Etiqueta
}

export function Card({ as: Etiqueta = 'div', className, ...props }: Props): React.ReactElement {
  return (
    <Etiqueta
      className={cn('rounded-card border border-line-card bg-paper shadow-suave', className)}
      {...props}
    />
  )
}
