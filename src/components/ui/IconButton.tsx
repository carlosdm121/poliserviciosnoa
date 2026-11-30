import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

import Link, { type LinkProps } from 'next/link'

import { cn } from '@/lib/cn'

/**
 * Botón circular de 44px para acciones con ícono.
 *
 * `aria-label` es obligatorio: sin texto visible, el lector de pantalla
 * necesita saber qué hace el botón.
 */

type Variante = 'tenue' | 'solido'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante
  'aria-label': string
}

const VARIANTES: Record<Variante, string> = {
  tenue: 'bg-noa-blue/10 text-noa-blue hover:bg-noa-blue hover:text-white',
  solido: 'bg-noa-blue text-white hover:bg-noa-deep',
}

export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { variante = 'tenue', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANTES[variante],
        className,
      )}
      {...props}
    />
  )
})

type PropsEnlace = LinkProps & {
  variante?: Variante
  className?: string
  'aria-label': string
  children: ReactNode
}

/** Misma forma que IconButton, pero navega. */
export function IconLink({
  variante = 'tenue',
  className,
  children,
  ...props
}: PropsEnlace): React.ReactElement {
  return (
    <Link
      className={cn(
        'grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2',
        VARIANTES[variante],
        className,
      )}
      {...props}
    >
      {children}
    </Link>
  )
}
