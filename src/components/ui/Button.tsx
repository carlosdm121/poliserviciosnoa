import { forwardRef, type ButtonHTMLAttributes } from 'react'

import Link, { type LinkProps } from 'next/link'

import { cn } from '@/lib/cn'

/**
 * Botón base del sistema.
 *
 * Las variantes viven en globals.css y usan solo tokens: el componente no
 * repite colores. `type="button"` por defecto evita el envío accidental de un
 * formulario; quien necesite enviar pasa `type="submit"`.
 */

type Variante = 'primary' | 'secondary' | 'ghost' | 'accent' | 'whatsapp'

const VARIANTES: Record<Variante, string> = {
  primary: 'btn-primario',
  secondary: 'btn-secundario',
  ghost: 'btn-ghost',
  accent: 'btn-acento',
  whatsapp: 'btn-whatsapp',
}

/** Clases para un enlace que debe verse como botón. */
export function clasesBoton(variante: Variante = 'primary', className?: string): string {
  return cn(VARIANTES[variante], className)
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante
  cargando?: boolean
  /** Texto mientras carga. Si no se pasa, se conserva el contenido original. */
  textoCargando?: string
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variante = 'primary', cargando = false, textoCargando, className, children, disabled, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type="button"
      disabled={disabled || cargando}
      aria-busy={cargando}
      className={cn(VARIANTES[variante], (disabled || cargando) && 'pointer-events-none opacity-50', className)}
      {...props}
    >
      {cargando && (
        <span
          aria-hidden="true"
          className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {cargando && textoCargando ? textoCargando : children}
    </button>
  )
})

type PropsEnlace = LinkProps & {
  variante?: Variante
  className?: string
  children: React.ReactNode
}

/** Misma forma que Button, pero navega. */
export function ButtonLink({
  variante = 'primary',
  className,
  children,
  ...props
}: PropsEnlace): React.ReactElement {
  return (
    <Link className={clasesBoton(variante, className)} {...props}>
      {children}
    </Link>
  )
}
