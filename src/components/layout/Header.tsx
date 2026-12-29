'use client'

import { useCallback, useEffect, useState } from 'react'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'

import { Mail, Menu, Phone, Search, User, X, MapPin } from 'lucide-react'
import { signIn, signOut, useSession } from 'next-auth/react'

import { BotonPublicarServicio, ModalPublicarOficio } from '@/components/auth/ModalPublicarOficio'
import { CampanaNotificaciones } from '@/components/home/mobile/CampanaNotificaciones'
import { Button, ButtonLink, clasesBoton } from '@/components/ui/Button'
import { IconButton, IconLink } from '@/components/ui/IconButton'
import { cn } from '@/lib/cn'
import { enlaceConsultaPortal, NOMBRE_PAGINA, rutaPorRol } from '@/lib/constantes'
import { PROVINCIAS_UI } from '@/lib/provincia'
import { leerProvincia, guardarProvincia } from '@/lib/provincia'
import { rutaSinNavegadorMovil } from '@/lib/rutas-publicas'

/**
 * Cabecera de la marca.
 *
 * Barra de provincia navy sólida; barra principal blanca con el logo, los enlaces actuales,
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

  // Enlaces de la cabecera PC (≥1024px): el buscador ancho reemplaza a
  // "Buscar servicios" y "Contactanos" queda en el menú/pie.
  const enlacesPc = [
    { href: '/#titulo-rubros', etiqueta: 'Categorías' },
    { href: '/publica-tu-servicio', etiqueta: 'Publicar mi servicio' },
    { href: '/ayuda', etiqueta: 'Ayuda' },
  ] as const

  return (
    <header className={cn('relative z-40', !rutaSinNavegadorMovil(pathname) && 'max-md:hidden')}>
      {/* Selector de provincia. El contacto y el alta de profesionales
          viven en el footer. */}
      <div className="bg-noa-void px-4 py-2 lg:bg-noa-deep">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-4 lg:max-w-[1200px]">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-noa-cyan" aria-hidden="true" />
            <span className="text-xs font-semibold text-noa-mist lg:text-white/85">Tu provincia:</span>
            <select
              value={provinciaActual}
              onChange={(e) => handleCambiarProvincia(e.target.value)}
              className="bg-noa-navy border border-noa-cyan/40 rounded-full px-3 py-1.5 text-xs font-semibold text-paper focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-cyan/40 focus-visible:ring-offset-2 focus-visible:ring-offset-noa-void cursor-pointer lg:border-white/40 lg:bg-white/10"
              aria-label="Cambiar provincia"
            >
              {PROVINCIAS_UI.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-noa-mist hidden sm:inline lg:text-white/85">
            Cambia de provincia cuando quieras
          </span>
        </div>
      </div>

      {/* Navegación principal: barra blanca con borde inferior azul. */}
      <nav className="sticky top-0 z-50 border-b-[3px] border-noa-blue bg-paper/95 backdrop-blur lg:border-b-0 lg:bg-noa-brand lg:shadow-md lg:backdrop-blur-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2 lg:max-w-[1200px] lg:gap-4 lg:py-3">
          <Link
            href="/"
            className="flex min-h-[44px] shrink-0 items-center gap-2"
            aria-label={`Ir al inicio de ${NOMBRE_PAGINA}`}
          >
            <Image
              src="/logo-n-transparente.webp"
              width={2017}
              height={765}
              alt=""
              priority
              unoptimized
              sizes="(min-width: 640px) 120px, 96px"
              className="h-9 w-auto sm:h-11"
            />
          </Link>

          {/* Buscador ancho de PC: reemplaza al ícono de lupa desde lg. */}
          <form
            action="/buscar"
            method="get"
            role="search"
            className="mx-4 hidden min-w-0 max-w-2xl flex-1 items-center lg:flex"
          >
            <div className="relative min-w-0 flex-1">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                name="q"
                aria-label="Estoy buscando"
                placeholder="Estoy buscando…"
                className="min-h-[48px] w-full rounded-full bg-white pl-11 pr-4 text-base text-ink shadow-inner outline-none placeholder:text-muted focus-visible:ring-2 focus-visible:ring-noa-cyan/60"
              />
            </div>
            <button
              type="submit"
              className="ml-2 inline-flex min-h-[48px] shrink-0 items-center rounded-full bg-noa-navy px-5 text-sm font-bold text-white transition-colors hover:bg-noa-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Buscar
            </button>
          </form>

          {/* Enlaces principales de PC: solo en pantallas grandes. */}
          <div className="hidden shrink-0 items-center gap-6 lg:flex lg:gap-5">
            {enlacesPc.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'link-nav text-sm font-semibold transition-colors lg:[--color-blue:#ffffff]',
                  item.etiqueta === 'Publicar mi servicio' && 'hidden xl:inline-flex',
                  activo(item.href)
                    ? 'link-nav-activo text-noa-blue lg:text-white'
                    : 'text-muted hover:text-noa-blue lg:text-white/85 lg:hover:text-white',
                )}
              >
                {item.etiqueta}
              </Link>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="lg:hidden">
              <IconLink href="/buscar" aria-label="Buscar profesionales">
                <Search className="h-5 w-5" aria-hidden="true" />
              </IconLink>
            </span>

            <CampanaNotificaciones tono="header" />

            <BotonPublicarServicio
              googleHabilitado={googleHabilitado}
              className={clasesBoton(
                'primary',
                'hidden px-5 md:inline-flex lg:bg-white lg:text-noa-brand lg:hover:bg-noa-cyan/90',
              )}
            >
              Publicá tu servicio
            </BotonPublicarServicio>

            {status === 'loading' ? (
              <span
                className="hidden h-11 w-28 animate-pulse rounded-full bg-surface md:block lg:bg-white/25"
                aria-hidden="true"
              />
            ) : autenticado ? (
              <>
                <Link
                  href={destino}
                  aria-label={`Ir a ${etiquetaDestino}`}
                  className="hidden min-h-[48px] max-w-[190px] items-center gap-2 px-3 text-sm font-semibold text-ink transition-colors hover:text-noa-blue md:inline-flex lg:text-white lg:hover:text-white"
                >
                  <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{nombreVisible}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut({ callbackUrl: '/' })}
                  className="hidden min-h-[48px] items-center px-3 text-sm font-semibold text-muted transition-colors hover:text-ink md:inline-flex lg:text-white/85 lg:hover:text-white"
                >
                  Cerrar sesión
                </button>
              </>
            ) : googleHabilitado ? (
              <Button
                variante="ghost"
                className="hidden px-3 md:inline-flex lg:text-white lg:hover:bg-white/10"
                onClick={() => void signIn('google', { callbackUrl: '/login' })}
              >
                <span className="lg:hidden">Entrá</span>
                <span className="hidden lg:inline">Ingresar</span>
              </Button>
            ) : (
              <ButtonLink
                href="/login"
                variante="ghost"
                className="hidden px-3 md:inline-flex lg:text-white lg:hover:bg-white/10"
              >
                <span className="lg:hidden">Entrá</span>
                <span className="hidden lg:inline">Ingresar</span>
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