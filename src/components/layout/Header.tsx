'use client'

import { useCallback, useEffect, useState } from 'react'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'

import { ArrowRight, Mail, Menu, Phone, Search, X } from 'lucide-react'

import { cn } from '@/lib/cn'
import { enlaceWhatsApp, NOMBRE_PAGINA } from '@/lib/constantes'

/**
 * Cabecera de la marca.
 *
 * Barra de utilidad navy con el contacto directo y el aviso de alta; barra
 * principal blanca con el logo, buscador y menú circular. El CTA azul queda
 * reservado a "Publicá tu servicio". El logo es el mismo archivo de siempre:
 * este componente solo lo escala.
 */
export function Header(): JSX.Element {
  const pathname = usePathname()
  const [abierto, setAbierto] = useState(false)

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

  const activo = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)

  return (
    <header className="relative z-40">
      {/* ------------------------------------------------------------------
       * Barra de utilidad: contacto + alta de profesionales.
       * ---------------------------------------------------------------- */}
      <div className="bg-noa-void text-paper">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href={enlaceWhatsApp('5493813845345')}
              className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-paper/20 px-3.5 py-1.5 text-xs font-semibold transition-colors hover:border-paper/40 hover:bg-paper/5 sm:text-sm"
            >
              <Phone className="h-3.5 w-3.5 text-noa-cyan" aria-hidden="true" />
              +5493813845345
            </a>
            <a
              href="mailto:poliserviciosnoa@gmail.com"
              className="hidden min-h-[36px] items-center gap-2 text-xs font-medium text-noa-mist transition-colors hover:text-paper sm:inline-flex sm:text-sm"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              poliserviciosnoa@gmail.com
            </a>
          </div>

          <Link
            href="/publica-tu-servicio"
            className="inline-flex min-h-[36px] items-center gap-2 rounded-full border border-noa-cyan/30 bg-noa-cyan/10 px-3.5 py-1.5 text-xs font-semibold text-noa-cyan transition-colors hover:border-noa-cyan/50 hover:bg-noa-cyan/15 sm:text-sm"
            aria-label="Tu espacio web en nuestra página — publicá tu servicio"
          >
            <span
              className="h-2 w-2 rounded-full bg-noa-cyan"
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Tu espacio web en nuestra página</span>
            <span className="sm:hidden">Tu espacio web</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* ------------------------------------------------------------------
       * Navegación principal: barra blanca con acento azul.
       * ---------------------------------------------------------------- */}
      <nav className="sticky top-0 z-50 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:py-3">
          <Link
            href="/"
            className="flex min-h-[44px] shrink-0 items-center gap-2"
            aria-label={`Ir al inicio de ${NOMBRE_PAGINA}`}
          >
            <Image
              src="/logo.webp"
              width={2172}
              height={724}
              alt=""
              priority
              className="h-9 w-auto sm:h-11"
            />
          </Link>

          {/* Enlaces principales: solo en pantallas grandes. */}
          <div className="hidden flex-1 items-center justify-end gap-6 lg:flex">
            {[
              { href: '/buscar', etiqueta: 'Explorar servicios' },
              { href: '/publica-tu-servicio', etiqueta: 'Para profesionales' },
              { href: '/ayuda', etiqueta: 'Ayuda' },
              { href: '/soporte', etiqueta: 'Contacto' },
            ].map((item) => (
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
            <Link
              href="/buscar"
              className="grid h-11 w-11 place-items-center rounded-full bg-noa-blue/10 text-noa-blue transition-colors hover:bg-noa-blue hover:text-white"
              aria-label="Buscar profesionales"
            >
              <Search className="h-5 w-5" aria-hidden="true" />
            </Link>

            <Link
              href="/registro"
              className="hidden min-h-[44px] items-center justify-center rounded-full bg-noa-blue px-5 text-sm font-bold text-white transition-colors hover:bg-noa-deep md:inline-flex"
            >
              Publicá tu servicio
            </Link>

            <Link
              href="/login"
              className="hidden min-h-[44px] items-center justify-center px-2 text-sm font-semibold text-ink transition-colors hover:text-noa-blue md:inline-flex"
            >
              Entrar
            </Link>

            <button
              id="boton-menu-movil"
              type="button"
              aria-expanded={abierto}
              aria-controls="menu-movil"
              onClick={toggleMenu}
              className={cn(
                'grid h-11 w-11 place-items-center rounded-full',
                'bg-noa-blue/10 text-noa-blue transition-colors',
                'hover:bg-noa-blue hover:text-white',
                'lg:hidden',
              )}
            >
              {abierto ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* ------------------------------------------------------------------
       * Menú móvil: panel accesible bajo la barra de navegación.
       * ---------------------------------------------------------------- */}
      {abierto && (
        <div
          id="menu-movil"
          role="menu"
          aria-label="Menú principal"
          className="border-t border-line bg-paper shadow-lg"
        >
          <div className="mx-auto max-w-7xl space-y-4 px-4 py-4">
            <ul role="none" className="space-y-1">
              {[
                { href: '/buscar', etiqueta: 'Explorar servicios' },
                { href: '/publica-tu-servicio', etiqueta: 'Para profesionales' },
                { href: '/ayuda', etiqueta: 'Ayuda' },
                { href: '/soporte', etiqueta: 'Contacto' },
                { href: '/login', etiqueta: 'Entrar' },
              ].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={cerrarMenu}
                    className={cn(
                      'flex min-h-[48px] w-full items-center rounded-xl px-3 text-base font-semibold transition-colors',
                      activo(item.href)
                        ? 'bg-noa-blue/10 text-noa-blue'
                        : 'text-ink hover:bg-surface',
                    )}
                  >
                    {item.etiqueta}
                  </Link>
                </li>
              ))}
            </ul>

            <Link
              href="/registro"
              onClick={cerrarMenu}
              className="btn-primario w-full"
            >
              Publicá tu servicio
            </Link>

            <div className="space-y-2 border-t border-line pt-4">
              <a
                href={enlaceWhatsApp('5493813845345')}
                className="flex min-h-[44px] items-center gap-2 rounded-xl px-2 font-semibold text-ink transition-colors hover:bg-surface"
              >
                <Phone className="h-4 w-4 text-noa-blue" aria-hidden="true" /> +5493813845345
              </a>
              <a
                href="mailto:poliserviciosnoa@gmail.com"
                className="flex min-h-[44px] items-center gap-2 rounded-xl px-2 font-medium text-muted transition-colors hover:bg-surface hover:text-ink"
              >
                <Mail className="h-4 w-4" aria-hidden="true" /> poliserviciosnoa@gmail.com
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
