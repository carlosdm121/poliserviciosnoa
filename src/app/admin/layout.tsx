import Link from 'next/link'

import { AdminNav } from '@/components/admin/AdminNav'
import { seccionesVisibles, textoRol } from '@/lib/admin'
import { exigirAccesoPagina } from '@/lib/admin-auth'

export const metadata = {
  title: 'Administración',
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

/**
 * Marco del panel.
 *
 * El menú se arma con la misma matriz de permisos que usan las páginas y las
 * acciones. Un moderador no ve Finanzas ni Configuración porque no puede
 * abrirlas; esconder el link es cortesía, la autorización real está en cada
 * página y en cada server action.
 */
export default async function LayoutAdmin({
  children,
}: {
  children: React.ReactNode
}): Promise<React.ReactElement> {
  const actor = await exigirAccesoPagina('inicio')
  const secciones = seccionesVisibles(actor.role)

  return (
    <div className="min-h-screen bg-paper">
      <header className="border-b-[3px] border-ink bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 lg:px-6">
          <div className="flex items-center gap-4">
            <Link href="/admin" className="text-lg font-black uppercase tracking-wide text-ink">
              Panel
            </Link>
            <span className="etiqueta border-noa-blue bg-noa-blue text-white">
              {textoRol(actor.role)}
            </span>
          </div>

          <div className="flex items-center gap-4 text-sm">
            <span className="hidden text-muted sm:inline">{actor.email}</span>
            <Link href="/" className="font-bold text-noa-blue underline underline-offset-2">
              Ver sitio
            </Link>
          </div>
        </div>
      </header>

      <div className="lg:flex">
        <aside className="border-b-[3px] border-ink bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:self-start lg:overflow-y-auto lg:border-b-0 lg:border-r-[3px]">
          <AdminNav secciones={secciones} />
        </aside>

        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  )
}
