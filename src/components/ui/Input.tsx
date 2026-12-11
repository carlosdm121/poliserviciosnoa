'use client'

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react'

import { ChevronDown } from 'lucide-react'

import { cn } from '@/lib/cn'

/**
 * Campos del sistema: 52px de alto, 16px de texto, borde azul claro y foco
 * azul con anillo visible.
 *
 * `useId` conecta etiqueta, control y mensajes. `labelOculto` existe para
 * buscadores donde el placeholder alcanza visualmente pero el lector de
 * pantalla necesita la etiqueta.
 */

type BaseProps = {
  label: string
  labelOculto?: boolean
  error?: string
  /** Ayuda que se muestra siempre. Útil para el formato esperado. */
  ayuda?: string
}

function Envoltorio({
  id,
  label,
  labelOculto,
  error,
  ayuda,
  children,
}: {
  id: string
  label: string
  labelOculto?: boolean
  error?: string
  ayuda?: string
  children: ReactNode
}): React.ReactElement {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className={labelOculto ? 'sr-only' : 'block text-sm font-semibold text-ink'}
      >
        {label}
      </label>

      {children}

      {ayuda && !error && (
        <p id={`${id}-ayuda`} className="text-xs text-muted">
          {ayuda}
        </p>
      )}

      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

type InputProps = BaseProps &
  InputHTMLAttributes<HTMLInputElement> & {
    /** Ícono decorativo a la izquierda del texto. */
    iconoIzquierdo?: ReactNode
    /** Ícono o botón a la derecha del texto (ej. toggle password). */
    iconoDerecho?: ReactNode
  }

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, labelOculto, error, ayuda, iconoIzquierdo, iconoDerecho, className, id, ...props },
  ref,
) {
  const idGenerado = useId()
  const inputId = id ?? idGenerado

  return (
    <Envoltorio
      id={inputId}
      label={label}
      labelOculto={labelOculto}
      error={error}
      ayuda={ayuda}
    >
      <div className="relative">
        {iconoIzquierdo && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          >
            {iconoIzquierdo}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : ayuda ? `${inputId}-ayuda` : undefined}
          className={cn('campo', iconoIzquierdo && 'pl-10', iconoDerecho && 'pr-10', error && 'campo-error', className)}
          {...props}
        />
        {iconoDerecho && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
          >
            {iconoDerecho}
          </span>
        )}
      </div>
    </Envoltorio>
  )
})

type SelectProps = BaseProps & SelectHTMLAttributes<HTMLSelectElement>

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, labelOculto, error, ayuda, className, id, children, ...props },
  ref,
) {
  const idGenerado = useId()
  const selectId = id ?? idGenerado

  return (
    <Envoltorio
      id={selectId}
      label={label}
      labelOculto={labelOculto}
      error={error}
      ayuda={ayuda}
    >
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${selectId}-error` : ayuda ? `${selectId}-ayuda` : undefined}
          className={cn('campo appearance-none pr-11', error && 'campo-error', className)}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        />
      </div>
    </Envoltorio>
  )
})

type TextareaProps = BaseProps & TextareaHTMLAttributes<HTMLTextAreaElement>

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, labelOculto, error, ayuda, className, id, rows = 4, ...props },
  ref,
) {
  const idGenerado = useId()
  const inputId = id ?? idGenerado

  return (
    <Envoltorio
      id={inputId}
      label={label}
      labelOculto={labelOculto}
      error={error}
      ayuda={ayuda}
    >
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${inputId}-error` : ayuda ? `${inputId}-ayuda` : undefined}
        className={cn('campo resize-y', error && 'campo-error', className)}
        {...props}
      />
    </Envoltorio>
  )
})
