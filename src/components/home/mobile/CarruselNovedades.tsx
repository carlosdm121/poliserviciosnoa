import Link from 'next/link'
import { ClipboardList, Grid2x2, Sparkles, Store } from 'lucide-react'

const NOVEDADES = [
  {
    href: '/publica-tu-servicio',
    titulo: 'Publicá tu servicio',
    texto: 'Mostrá tu trabajo gratis y recibí consultas.',
    Icono: Store,
  },
  {
    href: '#asistente-ia',
    titulo: 'Asistente IA',
    texto: 'Contá qué necesitás y te orientamos.',
    Icono: Sparkles,
  },
  {
    href: '#titulo-como-funciona-movil',
    titulo: 'Cómo funciona',
    texto: 'Buscá, elegí y escribí por WhatsApp.',
    Icono: ClipboardList,
  },
  {
    href: '#titulo-rubros-movil',
    titulo: 'Explorar rubros',
    texto: 'Encontrá el oficio que buscás.',
    Icono: Grid2x2,
  },
] as const

/**
 * Carrusel horizontal de novedades con información real del sitio.
 * No usa autoplay ni promociones inventadas; se desliza con scroll-snap.
 */
export function CarruselNovedades(): React.ReactElement {
  return (
    <section
      role="region"
      aria-label="Novedades"
      className="flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-line-card bg-gradient-to-br from-noa-blue to-noa-deep p-3 text-white shadow-suave"
    >
      <div className="flex min-w-0 items-center justify-between gap-2">
        <h2 className="font-display text-sm font-extrabold tracking-tight">Novedades</h2>
        <Sparkles className="h-4 w-4 shrink-0 text-noa-cyan" aria-hidden="true" />
      </div>

      <ul className="mt-2 flex min-w-0 flex-1 snap-x snap-mandatory gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {NOVEDADES.map(({ href, titulo, texto, Icono }) => (
          <li key={titulo} className="w-[88%] shrink-0 snap-center">
            <Link
              href={href}
              className="flex h-full min-h-[146px] min-w-0 flex-col justify-between rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15 text-white">
                <Icono className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="mt-2 block min-w-0">
                <span className="block break-words font-display text-sm font-extrabold leading-tight">
                  {titulo}
                </span>
                <span className="mt-1 block break-words text-[11px] leading-snug text-white/80">
                  {texto}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-1.5 flex items-center justify-center gap-1.5" aria-hidden="true">
        {NOVEDADES.map((item, indice) => (
          <span
            key={item.titulo}
            className={`h-1.5 w-1.5 rounded-full ${indice === 0 ? 'bg-white' : 'bg-white/40'}`}
          />
        ))}
      </div>
    </section>
  )
}
