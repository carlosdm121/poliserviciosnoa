'use client'

import Link from 'next/link'
import Image from 'next/image'
import { signIn, useSession } from 'next-auth/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown, X } from 'lucide-react'

import { IconoGoogle } from '@/components/auth/BotonGoogle'
import { cn } from '@/lib/cn'

/**
 * Modal "Publicar oficio".
 *
 * Pide la cuenta de Google antes de publicar. Se monta en un portal sobre
 * `document.body` para que ningún ancestro con `backdrop-blur`, `transform` u
 * `overflow-hidden` (el header, por ejemplo) recorte el diálogo.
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

    const overflowPrevio = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alEscape)
      document.body.style.overflow = overflowPrevio
    }
  }, [abierto, onCerrar])

  if (!abierto) return null

  function continuarConGoogle(): void {
    setCargando(true)
    void signIn('google', { callbackUrl: '/registro' }).catch(() => setCargando(false))
  }

  const contenido = (
    <div
      className="fixed inset-0 z-[100] overflow-y-auto bg-noa-void/70 backdrop-blur-sm"
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar()
      }}
    >
      <div className="flex min-h-full items-center justify-center p-4 sm:p-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-publicar-titulo"
          className="relative w-full max-w-[440px] overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-black/5"
        >
          <button
            ref={cerrarRef}
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="absolute right-3 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-cyan"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="relative overflow-hidden bg-gradient-to-br from-noa-void via-noa-navy to-noa-deep px-6 pb-5 pt-6 text-center">
            <div
              className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-noa-blue/30 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -right-8 -bottom-14 h-36 w-36 rounded-full bg-noa-cyan/20 blur-3xl"
              aria-hidden="true"
            />
            <Image
              src="/logo-escudo-noa.webp"
              alt="PoliserviciosNOA"
              width={64}
              height={64}
              className="relative mx-auto h-14 w-14 rounded-2xl object-contain sm:h-16 sm:w-16"
            />
            <h2
              id="modal-publicar-titulo"
              className="relative mt-3 text-lg font-extrabold tracking-tight text-white"
            >
              Publicar oficio
            </h2>
            <p className="relative mt-1 text-[11px] font-bold uppercase tracking-[0.2em] text-noa-cyan">
              Publicá gratis en tu zona
            </p>
          </div>

          <div className="px-5 pb-6 pt-6 text-center sm:px-8 sm:pb-7">
            <h3 className="text-2xl font-extrabold tracking-tight text-noa-navy">
              Entrá para publicar
            </h3>

            <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-muted sm:text-[15px]">
              Usamos tu cuenta de Google para que solo vos puedas editar o borrar tus
              publicaciones. Publicar es gratis. Tu email no se muestra en la página.
            </p>

            <button
              type="button"
              onClick={continuarConGoogle}
              disabled={cargando}
              className="mt-5 flex min-h-[52px] w-full items-center justify-center gap-3 rounded-full border border-line bg-white px-4 text-sm font-semibold text-noa-navy shadow-sm transition-colors hover:border-noa-blue/40 hover:bg-surface disabled:pointer-events-none disabled:opacity-60 sm:text-base"
            >
              <IconoGoogle />
              {cargando ? 'Conectando con Google…' : 'Continuar con Google'}
            </button>

            <hr className="my-5 border-line" />

            <ul className="flex flex-col items-center gap-2 text-sm font-medium text-ink sm:flex-row sm:flex-wrap sm:justify-center sm:gap-x-4 sm:gap-y-1">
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
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-noa-navy underline underline-offset-2 hover:text-noa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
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
    </div>
  )

  // En SSR (pruebas) no hay document; en el navegador sale del árbol del header.
  return typeof document === 'undefined' ? contenido : createPortal(contenido, document.body)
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
