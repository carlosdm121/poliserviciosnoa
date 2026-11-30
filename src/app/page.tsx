import Link from 'next/link'
import type { Metadata } from 'next'

import {
  GraduationCap,
  Heart,
  House,
  Laptop,
  Mountain,
  PartyPopper,
  Sparkles,
  Sprout,
  Truck,
  type LucideIcon,
} from 'lucide-react'

import { AccesosPorProvincia, BuscadorHome } from '@/components/home/BuscadorHome'
import { HeroSlideshow } from '@/components/home/HeroSlideshow'
import { InstalarApp } from '@/components/legales/InstalarApp'
import { ProfessionalCard } from '@/components/profesionales/ProfessionalCard'
import { prisma } from '@/lib/prisma'
import { NOMBRE_PAGINA, PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'
import { searchProfiles } from '@/server/search'
import { CONDICION_PERFIL_PUBLICO } from '@/services/publicacion'

/**
 * Metadatos de la home. Los hereda del layout, pero se declaran acá para
 * controlar título, descripción, canónica y tarjetas sociales con una URL
 * absoluta (Open Graph sin metadataBase absoluto no se renderiza en WhatsApp).
 */
export async function generateMetadata(): Promise<Metadata> {
  const descripcion =
    'Plomeros, electricistas, beauty, fletes, clases y más en Tucumán, Salta, ' +
    'Santiago del Estero, Catamarca y Jujuy. Contactá directo por WhatsApp.'

  return {
    title: `${NOMBRE_PAGINA} — Encontrá un profesional en el NOA`,
    description: descripcion,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'es_AR',
      siteName: NOMBRE_PAGINA,
      title: `${NOMBRE_PAGINA} — Encontrá un profesional en el NOA`,
      description: descripcion,
      url: '/',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${NOMBRE_PAGINA} — Encontrá un profesional en el NOA`,
      description: descripcion,
    },
  }
}

/** Home pública. Siempre en servidor: depende del catálogo de base de datos. */
export const dynamic = 'force-dynamic'

/**
 * Los íconos vienen del seed como nombre de Lucide. El mapa es explícito para
 * que el build no incluya la librería entera: solo estas 8 variantes.
 */
const ICONOS_GRUPO: Record<string, LucideIcon> = {
  House,
  Sprout,
  Truck,
  Laptop,
  Heart,
  GraduationCap,
  PartyPopper,
  Mountain,
}

const PASOS = [
  {
    titulo: 'Buscá por rubro y ciudad',
    descripcion: 'Elegí la provincia y el servicio que necesitás.',
  },
  {
    titulo: 'Elegí un profesional',
    descripcion: 'Mirá su perfil, sus fotos y sus valoraciones.',
  },
  {
    titulo: 'Escribile por WhatsApp',
    descripcion: 'Contacto directo, sin comisiones ni intermediarios.',
  },
] as const

export default async function HomePage(): Promise<React.ReactElement> {
  // Solo los grupos con rubros activos. Traer el árbol completo y filtrar en
  // memoria funciona en desarrollo y se rompe cuando el catálogo crezca.
  const grupos = await prisma.categoryGroup.findMany({
    where: {
      categories: { some: { isActive: true } },
    },
    orderBy: { sortOrder: 'asc' },
    select: {
      id: true,
      name: true,
      slug: true,
      icon: true,
      categories: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          name: true,
          slug: true,
          requiresLicense: true,
        },
      },
    },
  })

  // Conteo de perfiles visibles por rubro.
  //
  // Va aparte porque Prisma no permite filtrar dentro de `_count` cuando la
  // relación es de tipo muchos-a-muchos implícito (ProfileCategory). La
  // alternativa —traer todos los perfiles publicados y contarlos en memoria—
  // trae la tabla entera al servidor en cada visita a la home.
  const conteo = await prisma.profileCategory.groupBy({
    by: ['categoryId'],
    where: {
      // El filtro va en la relación, que sí es uno-a-muchos desde
      // ProfileCategory hacia Profile.
      profile: CONDICION_PERFIL_PUBLICO,
    },
    _count: { _all: true },
  })

  const perfilesPorRubro = new Map(conteo.map((fila) => [fila.categoryId, fila._count._all]))

  // Mejor valorados.
  //
  // `searchProfiles` ya ordena por corazones descendente, así que se reutiliza
  // en vez de repetir su `select`. Solo entran los perfiles con al menos un
  // corazón: un ranking todo en cero no dice nada y ocupa la portada.
  const { perfiles } = await searchProfiles({})
  const mejorValorados = perfiles.filter((perfil) => perfil.heartsCount > 0).slice(0, 6)

  return (
    <>
      {/* ------------------------------------------------------------------
       * Hero: slideshow de fotos con overlay navy. El texto y el buscador
       * van como children desde el server para no romper la frontera
       * server -> client.
       * ---------------------------------------------------------------- */}
      <HeroSlideshow
        items={[
          { src: '/trabajo1.webp', conTexto: true },
          { src: '/trabajo2.webp', conTexto: true },
          { src: '/trabajo3.webp', conTexto: true },
          { src: '/trabajo4.webp', conTexto: true },
        ]}
        texto={
          <div className="hero-texto">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-noa-cyan sm:text-xs">
              Tucumán · Salta · Santiago del Estero · Catamarca · Jujuy
            </p>

            <h1 className="max-w-4xl font-display text-[clamp(2.2rem,8vw,4rem)] font-extrabold leading-[1.05] tracking-tight text-white">
              El profesional
              <br />
              que necesitás,
              <br />
              <span className="text-noa-cyan">en tu zona.</span>
            </h1>

            <p className="max-w-prose text-base leading-relaxed text-paper/80 sm:text-lg">
              Plomeros, electricistas, beauty, fletes, clases y más. Los encontrás por rubro y ciudad,
              y los contactás directo por WhatsApp. Sin comisiones ni intermediarios.
            </p>
          </div>
        }
        buscador={<BuscadorHome />}
        extras={
          <ul className="flex flex-wrap gap-2">
            {['Sin comisiones', 'Contacto directo', `${PROVINCIAS_LISTA.length} provincias`].map(
              (texto) => (
                <li
                  key={texto}
                  className="inline-flex min-h-[34px] items-center rounded-full border border-paper/20 bg-paper/5 px-3.5 text-xs font-semibold text-paper/90"
                >
                  {texto}
                </li>
              ),
            )}
          </ul>
        }
      />

      {/* ------------------------------------------------------------------
       * Rubros
       * Cada grupo es una card. 57 rubros en una grilla única son 57
       * decisiones: hay que agrupar para que se pueda elegir.
       * ---------------------------------------------------------------- */}
      <section
        aria-labelledby="titulo-rubros"
        className="seccion-busqueda mx-auto max-w-6xl px-4"
      >
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-noa-blue">Rubros</p>
        <h2
          id="titulo-rubros"
          className="mt-2 text-title font-extrabold tracking-tight text-ink"
        >
          ¿Qué estás buscando?
        </h2>

        <div className="grupos-grid mt-8 sm:mt-10">
          {grupos.map((grupo) => {
            const Icono = ICONOS_GRUPO[grupo.icon] ?? Sparkles

            return (
              <div key={grupo.id} className="grupo-card">
                <div className="grupo-titulo">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-noa-blue/10 text-noa-blue">
                    <Icono className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>
                  <h3 className="grupo-titulo-texto">{grupo.name}</h3>
                </div>

                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {grupo.categories.map((rubro) => (
                    <li key={rubro.id}>
                      <Link href={`/buscar?rubro=${rubro.slug}`} className="chip-busqueda">
                        {rubro.name}
                        {/* El contador solo se muestra si hay oferta. Decir "0"
                            en un rubro es lo peor que puede mostrar la home. */}
                        {(perfilesPorRubro.get(rubro.id) ?? 0) > 0 && (
                          <span className="conteo">{perfilesPorRubro.get(rubro.id)}</span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </section>

      {mejorValorados.length > 0 && (
        <section
          aria-labelledby="titulo-mejor-valorados"
          className="mx-auto mt-16 max-w-6xl px-4"
        >
          <h2
            id="titulo-mejor-valorados"
            className="text-title font-extrabold tracking-tight text-ink"
          >
            Los mejor valorados
          </h2>

          <p className="mt-3 max-w-prose text-base leading-relaxed text-muted sm:text-lg">
            Los profesionales que más corazones juntaron de la gente que ya los contactó.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mejorValorados.map((perfil) => (
              <ProfessionalCard key={perfil.id} profile={perfil} logueado={false} />
            ))}
          </div>
        </section>
      )}

      <div className="mx-auto max-w-6xl px-4">
        <AccesosPorProvincia />
      </div>

      <InstalarApp />

      {/* ------------------------------------------------------------------
       * Cómo funciona
       * ---------------------------------------------------------------- */}
      <section
        aria-labelledby="titulo-como-funciona"
        className="mx-auto mt-16 max-w-6xl px-4"
      >
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-noa-blue">Simple</p>
        <h2
          id="titulo-como-funciona"
          className="mt-2 text-title font-extrabold tracking-tight text-ink"
        >
          Cómo funciona
        </h2>

        <ol className="mt-8 grid gap-6 sm:grid-cols-3">
          {PASOS.map((paso, indice) => (
            <li key={paso.titulo} className="flex gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-noa-blue text-base font-extrabold text-white">
                {indice + 1}
              </span>
              <div>
                <h3 className="text-base font-bold text-ink">{paso.titulo}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{paso.descripcion}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ------------------------------------------------------------------
       * Llamado a publicar
       * ---------------------------------------------------------------- */}
      <section className="mx-auto mt-16 max-w-6xl px-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-noa-blue to-noa-deep p-7 text-paper shadow-suave sm:p-12">
          <div
            className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-noa-cyan/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative">
            <h2 className="text-title font-extrabold tracking-tight">¿Ofrecés un servicio?</h2>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-paper/85 sm:text-lg">
              Publicá tu perfil, mostrale tu trabajo a la gente de tu zona y recibí consultas directo
              por WhatsApp. La suscripción renewea sola y te avisamos antes de cada cobro.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registro" className="btn-acento">
                Publicá tu servicio
              </Link>
              <Link
                href="/publica-tu-servicio"
                className="btn border-paper/30 bg-transparent text-paper shadow-none hover:border-paper/60 hover:bg-paper/10 hover:text-paper"
              >
                Saber más
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
