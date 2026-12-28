import Link from 'next/link'
import { ArrowRight, Clock } from 'lucide-react'

import { BotonPublicarServicio } from '@/components/auth/ModalPublicarOficio'
import { cn } from '@/lib/cn'
import type { PerfilResultadoBusqueda } from '@/server/search'
import type { PerfilDestacado } from '@/services/destacados'

import { BarraInferiorMovil } from './BarraInferiorMovil'
import { CabeceraMovil } from './CabeceraMovil'
import { CarruselNovedades } from './CarruselNovedades'
import { TarjetaProfesionalMovil } from './TarjetaProfesionalMovil'
import { iconoRubro } from './iconos'
import {
  normalizarDestacado,
  normalizarPerfil,
  seleccionarProfesionalesMovil,
} from './seleccion'

export type GrupoMovil = {
  id: string
  name: string
  slug: string
  icon: string
  categories: {
    id: string
    name: string
    slug: string
    icon: string
  }[]
}

type RubroMovil = GrupoMovil['categories'][number]

const SLUGS_URGENCIA = [
  'plomeria',
  'electricidad',
  'gas-matriculado',
  'cerrajeria',
  'aire-acondicionado',
] as const

const PALETAS_ACCESO = [
  'bg-[#EAF2FF] text-noa-blue',
  'bg-[#FFF4DB] text-[#B45309]',
  'bg-[#E8F7EF] text-[#047857]',
  'bg-[#FDECEC] text-[#BE123C]',
  'bg-[#F1ECFE] text-[#6D28D9]',
] as const

/** Intercala rubros de todos los grupos para que la fila no quede sesgada. */
export function repartirRubrosPorGrupo(grupos: readonly GrupoMovil[]): RubroMovil[] {
  const resultado: RubroMovil[] = []
  const maximo = Math.max(0, ...grupos.map((grupo) => grupo.categories.length))

  for (let indice = 0; indice < maximo; indice += 1) {
    for (const grupo of grupos) {
      const rubro = grupo.categories[indice]
      if (rubro) resultado.push(rubro)
    }
  }

  return resultado
}

function TarjetaCta({
  href,
  texto,
  ancha = false,
}: {
  href: string
  texto: string
  ancha?: boolean
}): React.ReactElement {
  return (
    <Link
      href={href}
      className={cn(
        'mb-3 flex min-h-[44px] min-w-0 items-center justify-between gap-2 break-inside-avoid rounded-2xl border border-dashed border-noa-blue/30 bg-paper p-3 text-sm font-semibold text-noa-blue shadow-card transition-colors hover:bg-noa-blue/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40',
        ancha && 'w-full',
      )}
    >
      <span className="min-w-0 break-words">{texto}</span>
      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </Link>
  )
}

/**
 * Capa móvil de la home (menor a 768px).
 *
 * Replica la jerarquía de una app de marketplace con marca propia: cabecera
 * azul, categorías, banner para publicar, accesos rápidos, novedades,
 * urgencias y grilla masonry con Destacados primero y mejor valorados después.
 * El resto de las secciones de la home se renderizan en `page.tsx`.
 */
export function HomeMovil({
  grupos,
  destacados,
  perfiles,
  googleHabilitado,
}: {
  grupos: readonly GrupoMovil[]
  destacados: readonly PerfilDestacado[]
  perfiles: readonly PerfilResultadoBusqueda[]
  googleHabilitado: boolean
}): React.ReactElement {
  const todosLosRubros = repartirRubrosPorGrupo(grupos)
  const categoriasCabecera = todosLosRubros.slice(0, 10)
  const siguientesAccesos = todosLosRubros.slice(10, 20)
  const accesosRapidos =
    siguientesAccesos.length >= 10
      ? siguientesAccesos
      : [
          ...siguientesAccesos,
          ...todosLosRubros.slice(0, Math.max(0, 10 - siguientesAccesos.length)),
        ]

  const rubrosUrgencia = SLUGS_URGENCIA.flatMap((slug) => {
    const rubro = todosLosRubros.find((item) => item.slug === slug)
    return rubro ? [rubro] : []
  }).slice(0, 3)

  const seleccion = seleccionarProfesionalesMovil(destacados, perfiles)
  const tarjetasDestacados = seleccion.destacados.map(normalizarDestacado)
  const tarjetasNoDestacados = seleccion.noDestacados.map(normalizarPerfil)

  return (
    <div data-home-movil className="w-full min-w-0 max-w-full overflow-x-clip bg-surface pb-4 md:hidden">
      <CabeceraMovil categorias={categoriasCabecera} />

      <div className="min-w-0 max-w-full">
        {/* Banner para publicar, con el flujo real de alta. */}
        <section aria-label="Publicá tu servicio" className="px-3 pt-3">
          <div className="flex min-w-0 items-center justify-between gap-2 rounded-2xl bg-gradient-to-r from-noa-blue to-noa-deep px-4 py-3 text-white shadow-suave">
            <div className="min-w-0">
              <p className="break-words font-display text-sm font-extrabold leading-tight">
                Publicá tu servicio
              </p>
              <p className="mt-0.5 text-[11px] text-white/80">Gratis, sin comisiones</p>
            </div>
            <BotonPublicarServicio
              googleHabilitado={googleHabilitado}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-full bg-white px-3.5 text-xs font-bold text-noa-blue transition-colors hover:bg-noa-cyan hover:text-accent-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Publicar
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </BotonPublicarServicio>
          </div>
        </section>

        {accesosRapidos.length > 0 && (
          <section aria-label="Accesos rápidos" className="mt-4 min-w-0 max-w-full">
            <ul className="flex w-full snap-x gap-2 overflow-x-auto px-3 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {accesosRapidos.map((rubro, indice) => {
                const Icono = iconoRubro(rubro.icon)
                return (
                  <li key={rubro.id} className="shrink-0 snap-start">
                    <Link
                      href={`/buscar?rubro=${rubro.slug}`}
                      className="flex w-[72px] min-w-0 flex-col items-center gap-1.5 rounded-xl px-1 py-1 text-center transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
                    >
                      <span
                        className={cn(
                          'grid h-14 w-14 place-items-center rounded-full shadow-sm',
                          PALETAS_ACCESO[indice % PALETAS_ACCESO.length],
                        )}
                      >
                        <Icono className="h-6 w-6" aria-hidden="true" />
                      </span>
                      <span className="line-clamp-2 w-full break-words text-[11px] font-semibold leading-tight text-ink">
                        {rubro.name}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        {/* Grilla inicial: Novedades + Urgencias. */}
        <div className="mt-3 grid min-w-0 grid-cols-2 gap-3 px-3">
          <CarruselNovedades />

          <aside
            aria-label="Urgencias 24 hs"
            className="min-w-0 overflow-hidden rounded-2xl border border-line-card bg-paper p-3 shadow-card"
          >
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-100 text-amber-700">
                <Clock className="h-4 w-4" aria-hidden="true" />
              </span>
              <h2 className="min-w-0 break-words font-display text-sm font-extrabold leading-tight text-ink">
                Urgencias 24 hs
              </h2>
            </div>

            <span className="mt-2 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-800">
              Próximamente
            </span>
            <p className="mt-2 text-[11px] leading-snug text-muted">
              Estamos preparando la guardia de urgencias. Por ahora buscá el rubro que necesitás.
            </p>

            <ul className="mt-2.5 space-y-1.5">
              {rubrosUrgencia.map((rubro) => (
                <li key={rubro.id} className="min-w-0">
                  <Link
                    href={`/buscar?rubro=${rubro.slug}`}
                    className="flex min-h-[36px] min-w-0 items-center justify-between gap-1 rounded-xl bg-amber-50 px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
                  >
                    <span className="truncate">{rubro.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              ))}
              {rubrosUrgencia.length === 0 && (
                <li className="min-w-0">
                  <Link
                    href="/buscar"
                    className="flex min-h-[36px] min-w-0 items-center justify-between gap-1 rounded-xl bg-amber-50 px-2.5 text-xs font-semibold text-ink transition-colors hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
                  >
                    <span className="truncate">Ver profesionales</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </li>
              )}
            </ul>
          </aside>
        </div>

        {/* Destacados primero. */}
        <section aria-labelledby="destacados-movil-titulo" className="mt-5 min-w-0 px-3">
          <h2
            id="destacados-movil-titulo"
            className="font-display text-lg font-extrabold tracking-tight text-ink"
          >
            Destacados en tu zona
          </h2>
          <p className="mt-0.5 text-xs leading-snug text-muted">
            Profesionales elegidos para aparecer primero este mes.
          </p>

          {tarjetasDestacados.length > 0 ? (
            <div className="mt-3 columns-2 gap-3">
              {tarjetasDestacados.map((perfil) => (
                <TarjetaProfesionalMovil key={perfil.id} perfil={perfil} />
              ))}
              {tarjetasDestacados.length % 2 === 1 && (
                <TarjetaCta href="/publica-tu-servicio#planes" texto="Conocé el plan Destacado" />
              )}
            </div>
          ) : (
            <div className="mt-3">
              <TarjetaCta href="/publica-tu-servicio#planes" texto="Conocé el plan Destacado" ancha />
            </div>
          )}
        </section>

        {/* No destacados reales del pool de mejor valorados. */}
        <section aria-labelledby="mejor-valorados-movil-titulo" className="mt-5 min-w-0 px-3">
          <h2
            id="mejor-valorados-movil-titulo"
            className="font-display text-lg font-extrabold tracking-tight text-ink"
          >
            Los mejor valorados
          </h2>
          <p className="mt-0.5 text-xs leading-snug text-muted">
            Los profesionales que más corazones juntaron de la gente que ya los contactó.
          </p>

          {tarjetasNoDestacados.length > 0 ? (
            <div className="mt-3 columns-2 gap-3">
              {tarjetasNoDestacados.map((perfil) => (
                <TarjetaProfesionalMovil key={perfil.id} perfil={perfil} />
              ))}
              {tarjetasNoDestacados.length % 2 === 1 && (
                <TarjetaCta href="/buscar" texto="Ver todos los profesionales" />
              )}
            </div>
          ) : (
            <div className="mt-3">
              <TarjetaCta href="/buscar" texto="Explorá todos los profesionales" ancha />
            </div>
          )}
        </section>
      </div>

      <BarraInferiorMovil googleHabilitado={googleHabilitado} />
    </div>
  )
}
