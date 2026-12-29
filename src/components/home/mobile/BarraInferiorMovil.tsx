'use client'

import { useEffect, useRef, useState } from 'react'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  ArrowRight,
  CirclePlus,
  Heart,
  HelpCircle,
  House,
  LayoutGrid,
  ListChecks,
  Menu,
  MessageCircle,
  Search,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'

import { BotonPublicarServicio } from '@/components/auth/ModalPublicarOficio'
import { cn } from '@/lib/cn'
import { rutaPorRol } from '@/lib/constantes'
import { rutaSinNavegadorMovil } from '@/lib/rutas-publicas'

type EnlaceMas = {
  href: string
  etiqueta: string
  Icono: LucideIcon
}

const CLASE_ACCION =
  'flex min-h-[56px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-noa-blue/40'

/**
 * Barra de navegación fija global de las páginas públicas en móvil.
 *
 * Inicio, Buscar y Publicar usan flujos reales. Favoritos todavía no existe y
 * muestra un aviso "Próximamente"; Más abre una hoja con enlaces reales.
 * En las rutas excluidas (panel/admin/ingreso) no se renderiza.
 */
export function BarraInferiorMovil({
  googleHabilitado,
}: {
  googleHabilitado: boolean
}): React.ReactElement | null {
  const pathname = usePathname()
  const { data: sesion, status } = useSession()
  const [masAbierto, setMasAbierto] = useState(false)
  const [avisoFavoritos, setAvisoFavoritos] = useState(false)
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const cerrarRef = useRef<HTMLButtonElement>(null)

  const autenticado = status === 'authenticated' && sesion?.user != null
  const enlacesMas: EnlaceMas[] = [
    {
      href: autenticado ? rutaPorRol(sesion?.user?.role) : '/login',
      etiqueta: autenticado ? 'Mi cuenta' : 'Ingresar',
      Icono: User,
    },
    { href: '/ayuda', etiqueta: 'Centro de ayuda', Icono: HelpCircle },
    { href: '/soporte', etiqueta: 'Contactanos', Icono: MessageCircle },
    { href: '/#titulo-como-funciona-movil', etiqueta: 'Cómo funciona', Icono: ListChecks },
    { href: '/#titulo-rubros-movil', etiqueta: 'Rubros', Icono: LayoutGrid },
  ]

  useEffect(() => {
    return () => {
      if (temporizadorRef.current) clearTimeout(temporizadorRef.current)
    }
  }, [])

  useEffect(() => {
    if (!masAbierto) return

    cerrarRef.current?.focus()
    function alPresionarTecla(evento: KeyboardEvent): void {
      if (evento.key === 'Escape') setMasAbierto(false)
    }

    document.addEventListener('keydown', alPresionarTecla)
    return () => document.removeEventListener('keydown', alPresionarTecla)
  }, [masAbierto])

  function avisarFavoritos(): void {
    setAvisoFavoritos(true)
    if (temporizadorRef.current) clearTimeout(temporizadorRef.current)
    temporizadorRef.current = setTimeout(() => setAvisoFavoritos(false), 2500)
  }

  if (rutaSinNavegadorMovil(pathname)) return null

  const inicioActivo = pathname === '/'
  const buscarActivo = pathname?.startsWith('/buscar') ?? false

  return (
    <>
      {avisoFavoritos && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(4.5rem_+_env(safe-area-inset-bottom))] left-1/2 z-50 w-max max-w-[calc(100vw_-_2rem)] -translate-x-1/2 rounded-full bg-ink px-4 py-2 text-center text-xs font-semibold text-white shadow-suave md:hidden"
        >
          Favoritos — Próximamente
        </div>
      )}

      <nav
        aria-label="Navegación inferior"
        data-barra-inferior-movil="true"
        className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-16px_rgba(11,18,32,0.25)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
          <li className="flex min-w-0 flex-1">
            <Link
              href="/"
              aria-current={inicioActivo ? 'page' : undefined}
              className={cn(CLASE_ACCION, inicioActivo ? 'text-[#0159de]' : 'text-muted hover:text-ink')}
            >
              <House className="h-5 w-5" aria-hidden="true" />
              <span>Inicio</span>
            </Link>
          </li>

          <li className="flex min-w-0 flex-1">
            <Link
              href="/buscar"
              aria-current={buscarActivo ? 'page' : undefined}
              className={cn(CLASE_ACCION, buscarActivo ? 'text-[#0159de]' : 'text-muted hover:text-ink')}
            >
              <Search className="h-5 w-5" aria-hidden="true" />
              <span>Buscar</span>
            </Link>
          </li>

          <li className="flex min-w-0 flex-1">
            <BotonPublicarServicio
              googleHabilitado={googleHabilitado}
              className={cn(CLASE_ACCION, 'text-muted hover:text-ink')}
            >
              <CirclePlus className="h-5 w-5" aria-hidden="true" />
              <span>Publicar</span>
            </BotonPublicarServicio>
          </li>

          <li className="flex min-w-0 flex-1">
            <button
              type="button"
              onClick={avisarFavoritos}
              aria-label="Favoritos (próximamente)"
              className={cn(CLASE_ACCION, 'text-muted hover:text-ink')}
            >
              <Heart className="h-5 w-5" aria-hidden="true" />
              <span>Favoritos</span>
            </button>
          </li>

          <li className="flex min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMasAbierto(true)}
              aria-haspopup="dialog"
              aria-expanded={masAbierto}
              aria-controls="mas-movil-hoja"
              className={cn(CLASE_ACCION, 'text-muted hover:text-ink')}
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
              <span>Más</span>
            </button>
          </li>
        </ul>
      </nav>

      {masAbierto && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMasAbierto(false)}
            className="absolute inset-0 h-full w-full cursor-default bg-ink/50"
          />
          <div
            id="mas-movil-hoja"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mas-movil-titulo"
            className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-paper px-4 pb-[calc(1.25rem_+_env(safe-area-inset-bottom))] pt-3 shadow-suave"
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-line" aria-hidden="true" />
            <div className="mt-2 flex items-center justify-between gap-2">
              <h2 id="mas-movil-titulo" className="font-display text-base font-extrabold text-ink">
                Más opciones
              </h2>
              <button
                ref={cerrarRef}
                type="button"
                onClick={() => setMasAbierto(false)}
                aria-label="Cerrar"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ul className="mt-2 divide-y divide-line">
              {enlacesMas.map(({ href, etiqueta, Icono }) => (
                <li key={etiqueta}>
                  <Link
                    href={href}
                    onClick={() => setMasAbierto(false)}
                    className="flex min-h-[52px] min-w-0 items-center gap-3 py-2 text-sm font-semibold text-ink transition-colors hover:text-noa-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#EAF2FF] text-noa-blue">
                      <Icono className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{etiqueta}</span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  )
}
