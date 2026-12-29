import Link from 'next/link'
import type { Metadata } from 'next'

import {
  ChevronDown,
  GraduationCap,
  Heart,
  House,
  Laptop,
  Mountain,
  PartyPopper,
  Sparkles,
  Sprout,
  Store,
  Truck,
  type LucideIcon,
} from 'lucide-react'

import { AccesosPorProvincia, BuscadorHome } from '@/components/home/BuscadorHome'
import { DoblePuerta } from '@/components/home/DoblePuerta'
import { HeroSlideshow } from '@/components/home/HeroSlideshow'
import { HomeMovil } from '@/components/home/mobile/HomeMovil'
import { HomeDesktop } from '@/components/home/desktop/HomeDesktop'
import { Destacados } from '@/components/busqueda/Destacados'
import { BloqueAnuncio } from '@/components/busqueda/BloqueAnuncio'
import { obtenerDestacadosHome } from '@/services/destacados'
import { InstalarApp } from '@/components/legales/InstalarApp'
import { ProfessionalCard } from '@/components/profesionales/ProfessionalCard'
import { BotonPublicarServicio } from '@/components/auth/ModalPublicarOficio'
import { ButtonLink, clasesBoton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { env } from '@/lib/env'
import { prisma } from '@/lib/prisma'
import { NOMBRE_PAGINA, PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'
import { searchProfiles } from '@/server/search'
import { AsistenteIA } from '@/components/busqueda/AsistenteIA'

const GOOGLE_HABILITADO = Boolean(env.google.clientId && env.google.clientSecret)

/**
 * Metadatos de la home. Los hereda del layout, pero se declaran acá para
 * controlar título, descripción, canónica y tarjetas sociales con una URL
 * absoluta (Open Graph sin metadataBase absoluto no se renderiza en WhatsApp).
 */
export async function generateMetadata(): Promise<Metadata> {
  const descripcion =
    'Plomeros, electricistas, beauty, fletes, clases y más en toda la Argentina. ' +
    'Contactá directo por WhatsApp.'

  return {
    title: `${NOMBRE_PAGINA} — Encontrá un profesional en toda la Argentina`,
    description: descripcion,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'es_AR',
      siteName: NOMBRE_PAGINA,
      title: `${NOMBRE_PAGINA} — Encontrá un profesional en toda la Argentina`,
      description: descripcion,
      url: '/',
      images: [
        {
          url: '/opengraph-image',
          width: 1200,
          height: 630,
          alt: `${NOMBRE_PAGINA} — Profesionales en toda la Argentina`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${NOMBRE_PAGINA} — Encontrá un profesional en toda la Argentina`,
      description: descripcion,
      images: ['/opengraph-image'],
    },
  }
}

/** Home pública. Siempre en servidor: depende del catálogo de base de datos. */
export const dynamic = 'force-dynamic'

/**
 * Los íconos vienen del seed como nombre de Lucide. El mapa es explícito para
 * que el build no incluya la librería entera: solo estas 9 variantes.
 */
const ICONOS_GRUPO: Record<string, LucideIcon> = {
  House,
  Sprout,
  Truck,
  Laptop,
  Heart,
  Store,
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
    descripcion: 'Mirá su perfil, sus fotos y las valoraciones.',
  },
  {
    titulo: 'Escribile por WhatsApp',
    descripcion: 'Contacto directo, sin comisiones ni intermediarios.',
  },
] as const

/** Indicadores de confianza con datos reales de la base. */
async function obtenerIndicadoresConfianza() {
  const [totalProfesionales, rubrosConPerfiles, provinciasConPerfiles] = await Promise.all([
    prisma.profile.count({
      where: { isPublished: true, moderationStatus: 'APPROVED' },
    }),
    // Rubros únicos con al menos un perfil publicado
    prisma.profileCategory.groupBy({
      by: ['categoryId'],
      where: {
        isPrimary: true,
        profile: { isPublished: true, moderationStatus: 'APPROVED' },
      },
    }).then((r) => r.length),
    // Provincias únicas con al menos un perfil publicado
    prisma.profile.groupBy({
      by: ['baseCityId'],
      where: {
        isPublished: true,
        moderationStatus: 'APPROVED',
        baseCityId: { not: null },
      },
    }).then((r) => r.length),
  ])

  return { totalProfesionales, rubrosConPerfiles, provinciasConPerfiles }
}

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
          icon: true,
          requiresLicense: true,
        },
      },
    },
  })

  // Mejor valorados.
  //
  // `searchProfiles` ya ordena por corazones descendente, así que se reutiliza
  // en vez de repetir su `select`. Solo entran los perfiles con al menos un
  // corazón: un ranking todo en cero no dice nada y ocupa la portada.
  const { perfiles } = await searchProfiles({})
  const mejorValorados = perfiles.filter((perfil) => perfil.heartsCount > 0).slice(0, 6)
  const destacados = await obtenerDestacadosHome(8)

  // Indicadores de confianza (datos reales, se ocultan si < 10).
  const { totalProfesionales, rubrosConPerfiles, provinciasConPerfiles } =
    await obtenerIndicadoresConfianza()

  return (
    <>
      {/* Capa exclusiva para pantallas menores a 768px. */}
      <HomeMovil
        grupos={grupos}
        destacados={destacados}
        perfiles={perfiles}
        googleHabilitado={GOOGLE_HABILITADO}
      />

      {/* Capa exclusiva para PC (≥1024px). */}
      <HomeDesktop
        grupos={grupos}
        destacados={destacados}
        perfiles={perfiles}
        indicadores={{ totalProfesionales, rubrosConPerfiles, provinciasConPerfiles }}
        googleHabilitado={GOOGLE_HABILITADO}
      />

      {/* ------------------------------------------------------------------
       * Hero: fondo navy con degradado, brillo cian arriba a la derecha,
       * foto de fondo con overlay navy. Label provincias en cyan y mayúsculas.
       * ---------------------------------------------------------------- */}
      <div className="hidden md:block lg:hidden">
      <HeroSlideshow
        items={[
          { src: '/trabajo1.webp', conTexto: true },
          { src: '/trabajo2.webp', conTexto: true },
          { src: '/trabajo3.webp', conTexto: true },
          { src: '/trabajo4.webp', conTexto: true },
        ]}
        texto={
          <div className="hero-texto">
            <p className="text-[11px] font-bold tracking-[0.18em] text-noa-cyan sm:text-xs">
              Toda la Argentina · 24 jurisdicciones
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
          <>
            <DoblePuerta />
            <ul className="flex flex-wrap gap-2 mt-4">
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
          </>
        }
      />
      </div>

      {/* Asistente de búsqueda: guía por problema, después del hero. */}
      <section id="asistente-ia" aria-label="Asistente IA" className="mx-auto max-w-6xl px-4 py-8 lg:hidden">
        <AsistenteIA />
      </section>

      {/* ------------------------------------------------------------------
       * Destacados del mes (los elige el admin) — después del hero
       * ---------------------------------------------------------------- */}
      <div className="hidden md:block lg:hidden">
      <Destacados
        perfiles={destacados}
        titulo="Destacados en tu zona"
        subtitulo="Estos profesionales fueron elegidos para aparecer primero durante este mes."
        ctaHref="/publica-tu-servicio#planes"
        ctaTexto="¿Querés aparecer acá? Conocé el plan Destacado"
      />
      </div>

      {/* ------------------------------------------------------------------
       * Indicadores de confianza: datos reales, solo si son ≥ 10.
       * ---------------------------------------------------------------- */}
      {(totalProfesionales >= 10 || rubrosConPerfiles >= 10 || provinciasConPerfiles >= 10) && (
        <section className="bg-surface mx-auto max-w-6xl px-4 py-6 lg:hidden" aria-labelledby="indicadores-confianza">
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-8 text-sm">
            {totalProfesionales >= 10 && (
              <span className="inline-flex items-center gap-1.5 text-ink/70">
                <span className="font-semibold text-ink">{totalProfesionales}</span>
                <span>{totalProfesionales === 1 ? 'profesional' : 'profesionales'}</span>
              </span>
            )}
            {rubrosConPerfiles >= 10 && (
              <span className="inline-flex items-center gap-1.5 text-ink/70">
                <span className="font-semibold text-ink">{rubrosConPerfiles}</span>
                <span>rubros con profesionales</span>
              </span>
            )}
            {provinciasConPerfiles >= 10 && (
              <span className="inline-flex items-center gap-1.5 text-ink/70">
                <span className="font-semibold text-ink">{provinciasConPerfiles}</span>
                <span>provincias con oferta</span>
              </span>
            )}
          </div>
        </section>
      )}

      {/* Identidad regional: siempre visible. */}
      <p className="mx-auto max-w-6xl px-4 py-2 text-xs font-bold tracking-[0.18em] text-noa-cyan text-center lg:hidden">
        Hecha en Tucumán para toda la Argentina.
      </p>

      {/* ------------------------------------------------------------------
       * Rubros
       * Cada grupo es una card. 57 rubros en una grilla única son 57
       * decisiones: hay que agrupar para que se pueda elegir.
       * ---------------------------------------------------------------- */}
      <section
        aria-labelledby="titulo-rubros-movil"
        className="seccion-busqueda bg-surface mx-auto max-w-6xl px-4 lg:hidden"
      >
        <SectionTitle etiqueta="Rubros" id="titulo-rubros-movil" titulo="¿Qué estás buscando?" />

        <div className="grupos-grid mt-8 sm:mt-10">
          {grupos.map((grupo) => {
            const Icono = ICONOS_GRUPO[grupo.icon] ?? Sparkles
            const total = grupo.categories.length
            const preview = grupo.categories.slice(0, 3)
            const restantes = total - preview.length

            return (
              <details
                key={grupo.id}
                className="group rounded-card border border-line-card bg-paper shadow-suave transition-colors hover:border-noa-blue/30 open:border-noa-blue/50"
              >
                <summary className="flex cursor-pointer list-none items-start gap-3 p-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2 sm:p-5 [&::-webkit-details-marker]:hidden">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-noa-blue/10 text-noa-blue">
                    <Icono className="h-[18px] w-[18px]" aria-hidden="true" />
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="grupo-titulo-texto">{grupo.name}</h3>
                      <ChevronDown
                        className="h-5 w-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
                        aria-hidden="true"
                      />
                    </div>

                    <p className="mt-1 text-sm text-muted group-open:hidden">
                      {preview.map((rubro, i) => (
                        <span key={rubro.id}>
                          {i > 0 && <span className="mx-1.5">·</span>}
                          {rubro.name}
                        </span>
                      ))}
                      {restantes > 0 && (
                        <span className="ml-1.5">+{restantes} más</span>
                      )}
                    </p>
                  </div>
                </summary>

                <div className="px-3.5 pb-3.5 sm:p-5">
                  <div className="flex flex-wrap gap-2">
                    {grupo.categories.map((rubro) => (
                      <Link
                        key={rubro.id}
                        href={`/buscar?rubro=${rubro.slug}`}
                        className="inline-flex h-10 items-center rounded-full bg-[#EAF2FF] px-3 text-sm font-semibold text-[#0B63E5] transition-colors hover:bg-[#0B63E5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40 focus-visible:ring-offset-2"
                      >
                        {rubro.name}
                      </Link>
                    ))}
                  </div>
                </div>
              </details>
            )
          })}
        </div>
      </section>

      {mejorValorados.length > 0 && (
        <div className="hidden md:block lg:hidden">
        <section
          aria-labelledby="titulo-mejor-valorados"
          className="bg-paper mx-auto mt-16 max-w-6xl px-4"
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
        </div>
      )}

      <div className="bg-surface mx-auto max-w-6xl px-4 lg:hidden">
        <AccesosPorProvincia />
      </div>

      <div className="lg:hidden">
        <InstalarApp elevarSobreBarra />
      </div>

      {/* ------------------------------------------------------------------
       * Cómo funciona
       * ---------------------------------------------------------------- */}
      <section
        aria-labelledby="titulo-como-funciona-movil"
        className="bg-paper mx-auto mt-16 max-w-6xl px-4 lg:hidden"
      >
        <SectionTitle etiqueta="Simple" id="titulo-como-funciona-movil" titulo="Cómo funciona" />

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
       * Anuncio AdSense — después de "Cómo funciona" (solo si slot configurado)
       * ---------------------------------------------------------------- */}
      <section className="mx-auto mt-16 max-w-6xl px-4 lg:hidden">
        <BloqueAnuncio slot="homeDespuesComoFunciona" />
      </section>

      {/* ------------------------------------------------------------------
       * Llamado a publicar
       * ---------------------------------------------------------------- */}
      <section className="bg-surface mx-auto mb-16 mt-16 max-w-6xl px-4 lg:hidden">
        <Card className="relative overflow-hidden rounded-3xl border-0 bg-gradient-to-br from-noa-blue to-noa-deep p-7 text-paper sm:p-12">
          <div
            className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-noa-cyan/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative">
            <h2 className="text-title font-extrabold tracking-tight">¿Ofrecés un servicio?</h2>
            <p className="mt-4 max-w-prose text-base leading-relaxed text-paper/85 sm:text-lg">
              Publicá tu perfil, mostrale tu trabajo a la gente de tu zona y recibí consultas directo
              por WhatsApp. Es gratis y no hay comisiones.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <BotonPublicarServicio
                googleHabilitado={GOOGLE_HABILITADO}
                className={clasesBoton('accent')}
              >
                Publicá tu servicio
              </BotonPublicarServicio>
              <ButtonLink
                href="/publica-tu-servicio"
                variante="ghost"
                className="border border-paper/30 text-paper hover:bg-paper/10 hover:text-paper"
              >
                Saber más
              </ButtonLink>
            </div>
          </div>
        </Card>
      </section>
    </>
  )
}
