'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

import { cn } from '@/lib/cn'
import type { GrupoSeccion, Seccion } from '@/lib/admin'

const GRUPOS: readonly { key: GrupoSeccion; label: string }[] = [
  { key: 'operacion', label: 'Operación diaria' },
  { key: 'negocio', label: 'Dinero y catálogo' },
  { key: 'sistema', label: 'Sistema' },
]

/**
 * Navegación del panel de administración.
 *
 * Es cliente porque marcar la sección activa necesita `usePathname`. El resto
 * del layout sigue en servidor: la matriz de permisos no cruza al navegador y
 * la autorización real se hace igual en cada página.
 *
 * En desktop la lista va vertical, agrupada: con 16 secciones una sola fila
 * no entra en ningún ancho de pantalla y las últimas quedan fuera de vista.
 * En móvil sigue siendo una franja horizontal, pero al cambiar de sección el
 * contenedor centra el ítem activo: sin esto, entrar a una sección del fondo
 * de la lista (Precios, p. ej.) marcaba un ítem que no se veía.
 */
export function AdminNav({
  secciones,
}: {
  secciones: readonly Seccion[]
}): React.ReactElement {
  const pathname = usePathname()
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const caja = contenedor.current
    if (!caja || caja.scrollWidth <= caja.clientWidth) return

    const activa = caja.querySelector<HTMLElement>('[aria-current="page"]')
    if (!activa) return

    caja.scrollLeft = activa.offsetLeft - (caja.clientWidth - activa.clientWidth) / 2
  }, [pathname])

  const grupos = GRUPOS.map((grupo) => ({
    ...grupo,
    items: secciones.filter((seccion) => seccion.grupo === grupo.key),
  })).filter((grupo) => grupo.items.length > 0)

  return (
    <nav aria-label="Secciones del panel">
      <div
        ref={contenedor}
        className="sin-barra relative flex gap-1 overflow-x-auto px-4 py-2 lg:flex-col lg:gap-2 lg:overflow-visible lg:px-3 lg:py-4"
      >
        {grupos.map((grupo, indice) => (
          <div
            key={grupo.key}
            className={cn(
              'flex shrink-0 items-center gap-1 lg:flex-col lg:items-stretch',
              indice > 0 && 'lg:border-t lg:border-ink/10 lg:pt-3',
            )}
          >
            <p className="hidden px-3 pb-1 text-xs font-bold uppercase tracking-widest text-muted lg:block">
              {grupo.label}
            </p>
            {grupo.items.map((seccion) => {
              const activa =
                seccion.href === '/admin'
                  ? pathname === '/admin'
                  : pathname === seccion.href || pathname.startsWith(`${seccion.href}/`)

              return (
                <Link
                  key={seccion.key}
                  href={seccion.href}
                  aria-current={activa ? 'page' : undefined}
                  className={cn(
                    'flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-3 py-2 text-sm font-bold uppercase tracking-wide transition-colors',
                    activa
                      ? 'bg-noa-blue text-white'
                      : 'text-ink hover:bg-noa-blue/10 hover:text-noa-blue',
                  )}
                >
                  {seccion.label}
                </Link>
              )
            })}
          </div>
        ))}
      </div>
    </nav>
  )
}
