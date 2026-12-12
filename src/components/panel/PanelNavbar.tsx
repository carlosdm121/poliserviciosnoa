'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BadgeCheck,
  CreditCard,
  Images,
  LayoutDashboard,
  ReceiptText,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from 'lucide-react'

import { cn } from '@/lib/cn'

/**
 * Secciones del panel.
 *
 * El tipo explícito es necesario: sin él, TypeScript infiere objetos distintos
 * para cada elemento y `seccion.exacto` no existe en los que no lo declaran.
 */
type Seccion = {
  href: string
  label: string
  icono: LucideIcon
  exacto?: boolean
}

const SECCIONES: readonly Seccion[] = [
  { href: '/panel', label: 'Resumen', icono: LayoutDashboard, exacto: true },
  { href: '/panel/perfil', label: 'Mi perfil', icono: UserRound },
  { href: '/panel/galeria', label: 'Fotos', icono: Images },
  { href: '/verificar-whatsapp', label: 'WhatsApp', icono: BadgeCheck },
  { href: '/panel/datos-fiscales', label: 'Datos fiscales', icono: ReceiptText },
  { href: '/panel/suscripcion', label: 'Mi plan', icono: CreditCard },
  { href: '/panel/cuenta/datos', label: 'Tus datos', icono: ShieldCheck },
]

/**
 * Navegación del panel.
 *
 * Pills con icono dentro del header navy. En móvil es una tira horizontal que
 * se desliza; desde `lg` envuelve y entran todas sin scroll. Son 7 secciones:
 * "Mi cuenta" se fue porque redirigía a "Tus datos" y duplicaba el destino.
 */
export function PanelNavbar(): React.ReactElement {
  const pathname = usePathname()

  return (
    <nav aria-label="Secciones del panel" className="sin-barra -mx-1 overflow-x-auto pb-1">
      <ul className="flex w-max gap-2 px-1 lg:w-auto lg:flex-wrap">
        {SECCIONES.map(({ href, label, icono: Icono, exacto }) => {
          const activa = exacto ? pathname === href : pathname.startsWith(href)

          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={activa ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-cyan focus-visible:ring-offset-2 focus-visible:ring-offset-noa-navy',
                  activa
                    ? 'bg-white text-noa-navy shadow-sm'
                    : 'bg-white/10 text-noa-silver hover:bg-white/20 hover:text-white',
                )}
              >
                <Icono className="h-4 w-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
