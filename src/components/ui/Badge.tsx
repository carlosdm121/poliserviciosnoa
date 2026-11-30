import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/cn'

/**
 * Etiqueta compacta para estados y categorías.
 *
 * Los tonos salen de tokens; no se pasa un color suelto por props.
 */

type Tono = 'azul' | 'cian' | 'neutro' | 'oscuro'

type Props = HTMLAttributes<HTMLSpanElement> & {
  tono?: Tono
}

const TONOS: Record<Tono, string> = {
  azul: 'border-noa-blue/15 bg-noa-blue/10 text-noa-deep',
  cian: 'border-noa-cyan/30 bg-noa-cyan/10 text-accent-ink',
  neutro: 'border-line-field bg-surface text-ink',
  oscuro: 'border-paper/20 bg-paper/5 text-paper/90',
}

export function Badge({ tono = 'neutro', className, ...props }: Props): React.ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold',
        TONOS[tono],
        className,
      )}
      {...props}
    />
  )
}
