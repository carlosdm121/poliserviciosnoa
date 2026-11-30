import type { ReactNode } from 'react'

import Link from 'next/link'

import { cn } from '@/lib/cn'

/**
 * Chip de provincia: píldora de 44px, azul sólido cuando está activa.
 *
 * Es un enlace, no un botón: navega a la página de la provincia.
 */

type Props = {
  href: string
  activo?: boolean
  children: ReactNode
  className?: string
}

export function ChipProvincia({
  href,
  activo = false,
  children,
  className,
}: Props): React.ReactElement {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex min-h-[44px] items-center rounded-full border px-5 text-sm font-semibold transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2',
        activo
          ? 'border-noa-blue bg-noa-blue text-white hover:bg-noa-deep'
          : 'border-line-field bg-paper text-ink hover:border-noa-blue/40 hover:text-noa-blue',
        className,
      )}
    >
      {children}
    </Link>
  )
}
