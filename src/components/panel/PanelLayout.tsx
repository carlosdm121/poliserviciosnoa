import { PanelNavbar } from './PanelNavbar'

type Props = {
  titulo: string
  descripcion?: string
  eyebrow?: string
  children: React.ReactNode
}

/**
 * Marco único de las pantallas del panel.
 *
 * Un solo encabezado navy por página: eyebrow, título y descripción, con la
 * navegación debajo. Antes cada página repetía su propio header y el título
 * aparecía dos o tres veces. El contenido va sobre `surface` para que las
 * tarjetas blancas se despeguen.
 */
export function PanelLayout({
  titulo,
  descripcion,
  eyebrow = 'Mi panel',
  children,
}: Props): React.ReactElement {
  return (
    <div className="min-h-[70vh] bg-surface">
      <header className="bg-noa-navy text-white">
        <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-noa-cyan">
            {eyebrow}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            {titulo}
          </h1>
          {descripcion && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-noa-silver">{descripcion}</p>
          )}

          <div className="mt-5 border-t border-white/10 pt-3">
            <PanelNavbar />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  )
}
