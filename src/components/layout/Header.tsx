'use client'

import { useCallback, useEffect, useState } from 'react'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'

import { ArrowRight, Mail, Menu, Phone, Search, User, X, MapPin } from 'lucide-react'
import { signIn, signOut, useSession } from 'next-auth/react'

import { BotonPublicarServicio, ModalPublicarOficio } from '@/components/auth/ModalPublicarOficio'
import { Button, ButtonLink, clasesBoton } from '@/components/ui/Button'
import { IconButton, IconLink } from '@/components/ui/IconButton'
import { cn } from '@/lib/cn'
import { enlaceConsultaPortal, NOMBRE_PAGINA, rutaPorRol } from '@/lib/constantes'
import { PROVINCIAS_UI } from '@/lib/provincia'
import { leerProvincia, guardarProvincia } from '@/lib/provincia'

/**
 * Cabecera de la marca.
 *
 * Barra de utilidad navy con el botón "Comunicate" (WhatsApp) en píldora azul
 * y el alta de profesionales; barra principal blanca con el logo, los enlaces actuales,
 * IconButtons redondos y borde inferior azul de 3px. El logo es el mismo
 * archivo de siempre: este componente solo lo escala.
 */
export function Header({ googleHabilitado = false }: { googleHabilitado?: boolean }): JSX.Element {
  const pathname = usePathname()
  const { data: sesion, status } = useSession()

  const autenticado = status === 'authenticated' && sesion?.user != null
  const destino = rutaPorRol(sesion?.user?.role)
  const rol = sesion?.user?.role
  const etiquetaDestino =
    rol === 'ADMIN' || rol === 'MODERADOR'
      ? 'Administración'
      : rol === 'CLIENT'
        ? 'Mis contactos'
        : 'Mi panel'
  const nombreVisible =
    sesion?.user?.name?.trim() || sesion?.user?.email?.split('@')[0] || 'Mi cuenta'
  const [abierto, setAbierto] = useState(false)
  const [modalPublicar, setModalPublicar] = useState(false)

  // Provincia actual (localStorage + cookie)
  const [provinciaActual, setProvinciaActual] = useState<string>('tucuman')

  useEffect(() => {
    const guardada = leerProvincia()
    if (guardada) setProvinciaActual(guardada)
  }, [])

  const handleCambiarProvincia = (slug: string) => {
    setProvinciaActual(slug)
    guardarProvincia(slug)
    // Recargar para que el servidor use la cookie
    window.location.href = `/${slug}`
  }

  // Cierra el menú al cambiar de ruta (navegación sin recarga de página).
  useEffect(() => {
    setAbierto(false)
  }, [pathname])

  const toggleMenu = useCallback(() => setAbierto((a) => !a), [])
  const cerrarMenu = useCallback(() => setAbierto(false), [])

  // Esc cierra el menú y devuelve el foco al botón.
  useEffect(() => {
    function tecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        cerrarMenu()
        document.getElementById('boton-menu-movil')?.focus()
      }
    }
    if (abierto) {
      window.addEventListener('keydown', tecla)
    }
    return () => window.removeEventListener('keydown', tecla)
  }, [abierto, cerrarMenu])

  const activo = (href: string) => pathname === href || pathname.startsWith(`${href}/`)

  const claseMenu = (href: string) =>
    cn(
      'flex min-h-[48px] w-full items-center rounded-xl px-3 text-base font-semibold transition-colors',
      activo(href) ? 'bg-noa-blue/10 text-noa-blue' : 'text-ink hover:bg-surface',
    )

  const enlaces = [
    { href: '/buscar', etiqueta: 'Buscar servicios' },
    { href: '/publica-tu-servicio', etiqueta: 'Publicar mi servicio' },
    { href: '/ayuda', etiqueta: 'Centro de ayuda' },
    { href: '/soporte', etiqueta: 'Contactanos' },
  ] as const

  return (
    <header className="relative z-40">
      {/* Barra de utilidad: contacto + alta de profesionales. */}
      <div className="bg-noa-void text-paper">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5">
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href={enlaceConsultaPortal()}
              aria-label="Comunicate por WhatsApp"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-noa-blue px-4 text-xs font-semibold text-white transition-colors hover:bg-noa-deep sm:text-sm"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              Comunicate
            </a>
            <a
              href="mailto:poliserviciosnoa@gmail.com"
              className="hidden min-h-[48px] items-center gap-2 text-xs font-medium text-noa-mist transition-colors hover:text-paper sm:inline-flex sm:text-sm"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              poliserviciosnoa@gmail.com
            </a>
          </div>

          <Link
            href="/publica-tu-servicio"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-noa-cyan/40 bg-noa-cyan/10 px-4 text-xs font-semibold text-noa-cyan transition-colors hover:border-noa-cyan/60 hover:bg-noa-cyan/15 sm:text-sm"
            aria-label="Tu espacio web en nuestra página — publicá tu servicio"
          >
            <span className="h-2 w-2 rounded-full bg-noa-cyan" aria-hidden="true" />
            <span className="hidden sm:inline">Tu espacio web en nuestra página</span>
            <span className="sm:hidden">Tu espacio web</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Selector de provincia en la barra de utilidad */}
      <div className="bg-noa-navy/50 border-t border-noa-blue/20 px-4 py-2">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-noa-cyan" aria-hidden="true" />
            <span className="text-xs font-semibold text-noa-mist">Tu provincia:</span>
            <select
              value={provinciaActual}
              onChange={(e) => handleCambiarProvincia(e.target.value)}
              className="bg-noa-navy border border-noa-blue/40 rounded-full px-3 py-1.5 text-xs font-semibold text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-cyan/40 focus-visible:ring-offset-2 focus-visible:ring-offset-noa-navy cursor-pointer"
              aria-label="Cambiar provincia"
            >
              {PROVINCIAS_UI.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-noa-mist hidden sm:inline">
            Cambia de provincia cuando quieras
          </span>
        </div>
      </div>

      {/* Navegación principal: barra blanca con borde inferior azul. */}
      <nav className="sticky top-0 z-50 border-b-[3px] border-noa-blue bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2">
          <Link
            href="/"
            className="flex min-h-[44px] shrink-0 items-center gap-2"
            aria-label={`Ir al inicio de ${NOMBRE_PAGINA}`}
          >
            <Image
              src="/logo-n.webp"
              width={2048}
              height={768}
              alt=""
              priority
              sizes="(min-width: 640px) 120px, 96px"
              className="h-9 w-auto sm:h-11"
            />
          </Link>

          {/* Enlaces principales: solo en pantallas grandes. */}
          <div className="hidden flex-1 items-center justify-end gap-6 lg:flex">
            {enlaces.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'link-nav text-sm font-semibold transition-colors',
                  activo(item.href) ? 'link-nav-activo text-noa-blue' : 'text-muted hover:text-noa-blue',
                )}
              >
                {item.etiqueta}
              </Link>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <IconLink href="/buscar" aria-label="Buscar profesionales">
              <Search className="h-5 w-5" aria-hidden="true" />
            </IconLink>

            <BotonPublicarServicio
              googleHabilitado={googleHabilitado}
              className={clasesBoton('primary', 'hidden px-5 md:inline-flex')}
            >
              Publicá tu servicio
            </BotonPublicarServicio>

            {status === 'loading' ? (
              <span
                className="hidden h-11 w-28 animate-pulse rounded-full bg-surface md:block"
                aria-hidden="true"
              />
            ) : autenticado ? (
              <>
                <Link
                  href={destino}
                  aria-label={`Ir a ${etiquetaDestino}`}
                  className="hidden min-h-[48px] max-w-[190px] items-center gap-2 px-3 text-sm font-semibold text-ink transition-colors hover:text-noa-blue md:inline-flex"
                >
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{nombreVisible}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut({ callbackUrl: '/' })}
                  className="hidden min-h-[48px] items-center px-3 text-sm font-semibold text-muted transition-colors hover:text-ink md:inline-flex"
                >
                  Cerrar sesión
                </button>
              </>
            ) : googleHabilitado ? (
              <Button
                variante="ghost"
                className="hidden px-3 md:inline-flex"
                onClick={() => void signIn('google', { callbackUrl: '/login' })}
              >
                Entrá
              </Button>
            ) : (
              <ButtonLink
                href="/login"
                variante="ghost"
                className="hidden px-3 md:inline-flex"
              >
                Entrá
              </ButtonLink>
            )}

            <IconButton
              id="boton-menu-movil"
              aria-expanded={abierto}
              aria-controls="menu-movil"
              aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
              onClick={toggleMenu}
              className="lg:hidden flex w-auto min-w-11 items-center gap-1.5 px-3"
            >
              {abierto ? (
                <>
                  <X className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold">Cerrar</span>
                </>
              ) : (
                <>
                  <Menu className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold">Menú</span>
                </>
              )}
            </IconButton>
          </div>
        </div>
      </nav>

      {/* Menú móvil: panel accesible bajo la barra de navegación. */}
      {abierto && (
        <div
          id="menu-movil"
          role="menu"
          aria-label="Menú principal"
          className="border-b border-line bg-paper shadow-suave"
        >
          <div className="mx-auto max-w-7xl space-y-4 px-4 py-4">
            <ul role="none" className="space-y-1">
              {enlaces.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} onClick={cerrarMenu} className={claseMenu(item.href)}>
                    {item.etiqueta}
                  </Link>
                </li>
              ))}
              <li>
                {autenticado ? (
                  <Link href={destino} onClick={cerrarMenu} className={claseMenu(destino)}>
                    {etiquetaDestino}
                  </Link>
                ) : googleHabilitado ? (
                  <button
                    type="button"
                    onClick={() => {
                      cerrarMenu()
                      void signIn('google', { callbackUrl: '/login' })
                    }}
                    className="flex min-h-[48px] w-full items-center rounded-xl px-3 text-base font-semibold text-ink transition-colors hover:bg-surface"
                  >
                    Entrar
                  </button>
                ) : (
                  <Link href="/login" onClick={cerrarMenu} className={claseMenu('/login')}>
                    Entrar
                  </Link>
                )}
              </li>
            </ul>

            {autenticado && (
              <button
                type="button"
                onClick={() => void signOut({ callbackUrl: '/' })}
                className="flex min-h-[48px] w-full items-center rounded-xl px-3 text-base font-semibold text-ink transition-colors hover:bg-surface"
              >
                Cerrar sesión
              </button>
            )}

            {googleHabilitado && status !== 'authenticated' ? (
              <button
                type="button"
                onClick={() => {
                  cerrarMenu()
                  setModalPublicar(true)
                }}
                className={clasesBoton('primary', 'w-full')}
              >
                Publicá tu servicio
              </button>
            ) : (
              <BotonPublicarServicio
                googleHabilitado={googleHabilitado}
                onClick={cerrarMenu}
                className={clasesBoton('primary', 'w-full')}
              >
                Publicá tu servicio
              </BotonPublicarServicio>
            )}

            <div className="space-y-2 border-t border-line pt-4">
              <a
                href={enlaceConsultaPortal()}
                aria-label="Comunicate por WhatsApp"
                className="flex min-h-[48px] items-center gap-2 rounded-xl px-2 font-semibold text-ink transition-colors hover:bg-surface"
              >
                <Phone className="h-4 w-4 text-noa-blue" aria-hidden="true" /> Comunicate por WhatsApp
              </a>
              <a
                href="mailto:poliserviciosnoa@gmail.com"
                className="flex min-h-[48px] items-center gap-2 rounded-xl px-2 font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
              >
                <Mail className="h-4 w-4" aria-hidden="true" /> poliserviciosnoa@gmail.com
              </a>
            </div>
          </div>
        </div>
      )}

      {modalPublicar && (
        <ModalPublicarOficio abierto onCerrar={() => setModalPublicar(false)} />
      )}
    </header>
  )
}