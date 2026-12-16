'use client'

import Link from 'next/link'
import { signIn, useSession } from 'next-auth/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, ChevronDown, LogIn, X } from 'lucide-react'

import { IconoGoogle } from '@/components/auth/BotonGoogle'
import { cn } from '@/lib/cn'

/**
 * Modal "Publicar oficio".
 *
 * Pide la cuenta de Google antes de publicar. Si Google no está configurado,
 * el llamador no lo abre y el botón navega directo al registro de siempre.
 */
export function ModalPublicarOficio({
  abierto,
  onCerrar,
}: {
  abierto: boolean
  onCerrar: () => void
}): React.ReactElement | null {
  const [cargando, setCargando] = useState(false)
  const [verPorQue, setVerPorQue] = useState(false)
  const cerrarRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!abierto) return
    cerrarRef.current?.focus()

    function alEscape(evento: KeyboardEvent): void {
      if (evento.key === 'Escape') onCerrar()
    }
    document.addEventListener('keydown', alEscape)
    return () => document.removeEventListener('keydown', alEscape)
  }, [abierto, onCerrar])

  if (!abierto) return null

  function continuarConGoogle(): void {
    setCargando(true)
    void signIn('google', { callbackUrl: '/registro' }).catch(() => setCargando(false))
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-noa-void/60 p-4 backdrop-blur-sm"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-publicar-titulo"
        className="w-full max-w-[480px] overflow-hidden rounded-[22px] border border-line bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id="modal-publicar-titulo" className="text-lg font-extrabold text-noa-navy">
            Publicar oficio
          </h2>
          <button
            ref={cerrarRef}
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 pb-7 pt-8 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-orange-50">
            <LogIn className="h-9 w-9 text-orange-500" aria-hidden="true" />
          </div>

          <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-noa-navy">
            Entrá para publicar
          </h3>

          <p className="mx-auto mt-3 max-w-sm text-[15px] leading-relaxed text-muted">
            Usamos tu cuenta de Google para que solo vos puedas editar o borrar tus
            publicaciones. Publicar es gratis. Tu email no se muestra en la página.
          </p>

          <button
            type="button"
            onClick={continuarConGoogle}
            disabled={cargando}
            className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl border border-line bg-white px-4 text-base font-semibold text-noa-navy transition-colors hover:bg-surface disabled:pointer-events-none disabled:opacity-60"
          >
            <IconoGoogle />
            {cargando ? 'Conectando con Google…' : 'Continuar con Google'}
          </button>

          <hr className="my-6 border-line" />

          <ul
            className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm font-medium text-ink"
            role="list"
          >
            {['Sin tarjeta', 'Sin comisiones', 'Lo borrás cuando quieras'].map((texto) => (
              <li key={texto} className="flex items-center gap-1.5">
                <Check className="h-4 w-4 shrink-0 text-green-600" aria-hidden="true" />
                {texto}
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => setVerPorQue((valor) => !valor)}
            aria-expanded={verPorQue}
            className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-noa-navy underline underline-offset-2 hover:text-noa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
          >
            ¿Por qué es gratis?
            <ChevronDown
              className={cn('h-4 w-4 transition-transform', verPorQue && 'rotate-180')}
              aria-hidden="true"
            />
          </button>

          {verPorQue && (
            <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted">
              Publicar en PoliserviciosNOA es gratuito: no cobramos comisiones ni exigimos
              suscripción para que tu perfil aparezca. Solo pedimos una cuenta de Google para que
              nadie más pueda editar o borrar tu publicación.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * Botón "Publicá tu servicio".
 *
 * Sin sesión y con Google configurado abre el modal de ingreso; con sesión (o
 * sin Google) navega al registro, que ya sabe si mostrar el formulario o el
 * panel según el rol.
 */
export function BotonPublicarServicio({
  googleHabilitado,
  className,
  onClick,
  children,
}: {
  googleHabilitado: boolean
  className?: string
  onClick?: () => void
  children: ReactNode
}): React.ReactElement {
  const { status } = useSession()
  const [abierto, setAbierto] = useState(false)

  if (!googleHabilitado || status === 'authenticated') {
    return (
      <Link href="/registro" className={className} onClick={onClick}>
        {children}
      </Link>
    )
  }

  return (
    <>
      <button
        type="button"
        className={className}
        onClick={() => {
          onClick?.()
          setAbierto(true)
        }}
      >
        {children}
      </button>
      <ModalPublicarOficio abierto={abierto} onCerrar={() => setAbierto(false)} />
    </>
  )
}
