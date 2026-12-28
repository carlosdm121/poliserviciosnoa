import Link from 'next/link'

import {
  ArrowRight,
  BarChart3,
  Clock,
  Megaphone,
  MessageCircle,
  Sparkles,
  Star,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

import { BotonPublicarServicio } from '@/components/auth/ModalPublicarOficio'
import { AsistenteIA } from '@/components/busqueda/AsistenteIA'
import { BloqueAnuncio } from '@/components/busqueda/BloqueAnuncio'
import { AccesosPorProvincia } from '@/components/home/BuscadorHome'
import { iconoRubro } from '@/components/home/mobile/iconos'
import { repartirRubrosPorGrupo, type GrupoMovil } from '@/components/home/mobile/HomeMovil'
import { InstalarApp } from '@/components/legales/InstalarApp'
import { ButtonLink, clasesBoton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { cn } from '@/lib/cn'
import { PRECIOS } from '@/lib/precios'
import type { PerfilResultadoBusqueda } from '@/server/search'
import type { PerfilDestacado } from '@/services/destacados'

import { BannerDesktop } from './BannerDesktop'
import { CategoriasDesktop } from './CategoriasDesktop'
import { InspiradoDesktop } from './InspiradoDesktop'
import { TarjetaDestacadoDesktop } from './TarjetaDestacadoDesktop'
import { TarjetasPersonales } from './TarjetasPersonales'

type Indicadores = { totalProfesionales: number; rubrosConPerfiles: number; provinciasConPerfiles: number }

const SLUGS_URGENCIA = ['plomeria', 'electricidad', 'gas-matriculado', 'cerrajeria', 'aire-acondicionado'] as const

const PALETAS_ACCESO = [
  'bg-[#EAF2FF] text-noa-blue',
  'bg-[#FFF4DB] text-[#B45309]',
  'bg-[#E8F7EF] text-[#047857]',
  'bg-[#FDECEC] text-[#BE123C]',
  'bg-[#F1ECFE] text-[#6D28D9]',
] as const

const BENEFICIOS: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: Wallet,
    titulo: 'Sin comisiones',
    texto: 'Sin comisiones por trabajo ni por contacto. Te quedás con lo que ganás.',
  },
  {
    icono: MessageCircle,
    titulo: 'Contacto directo',
    texto: 'Contacto directo por WhatsApp (sin intermediarios).',
  },
  {
    icono: BarChart3,
    titulo: 'Tu panel',
    texto: 'Panel de métricas: visitas, clics y corazones de tu perfil.',
  },
]

const PASOS = [
  { titulo: 'Buscá por rubro y ciudad', descripcion: 'Elegí la provincia y el servicio que necesitás.' },
  { titulo: 'Elegí un profesional', descripcion: 'Mirá su perfil, sus fotos y las valoraciones.' },
  { titulo: 'Escribile por WhatsApp', descripcion: 'Contacto directo, sin comisiones ni intermediarios.' },
] as const

function Contenedor({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}): React.ReactElement {
  return <div className={cn('mx-auto w-full max-w-[1200px] px-4', className)}>{children}</div>
}

/**
 * Capa exclusiva para PC (≥1024px) de la home. Misma estructura de secciones
 * que la referencia visual, con datos reales del directorio.
 */
export function HomeDesktop({
  grupos,
  destacados,
  perfiles,
  indicadores,
  googleHabilitado,
}: {
  grupos: readonly GrupoMovil[]
  destacados: readonly PerfilDestacado[]
  perfiles: readonly PerfilResultadoBusqueda[]
  indicadores: Indicadores
  googleHabilitado: boolean
}): React.ReactElement {
  const todosLosRubros = repartirRubrosPorGrupo(grupos)
  const accesos = todosLosRubros.slice(0, 10)
  const rubrosUrgencia = SLUGS_URGENCIA.flatMap((slug) => {
    const rubro = todosLosRubros.find((item) => item.slug === slug)
    return rubro ? [rubro] : []
  }).slice(0, 3)
  const precioDestacado = `$${PRECIOS.destacado.monto.toLocaleString('es-AR')}/mes`

  return (
    <div data-home-escritorio className="hidden w-full bg-surface lg:block">
      <BannerDesktop />

      <Contenedor>
        <TarjetasPersonales perfiles={perfiles} />

        {accesos.length > 0 && (
          <section aria-label="Accesos rápidos" className="mt-12">
            <ul className="grid grid-cols-10 gap-2">
              {accesos.map((rubro, indice) => {
                const Icono = iconoRubro(rubro.icon)
                return (
                  <li key={rubro.id}>
                    <Link
                      href={`/buscar?rubro=${rubro.slug}`}
                      className="flex flex-col items-center gap-2 rounded-xl px-1 py-1 text-center transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
                    >
                      <span
                        className={cn(
                          'grid h-16 w-16 place-items-center rounded-full shadow-sm',
                          PALETAS_ACCESO[indice % PALETAS_ACCESO.length],
                        )}
                      >
                        <Icono className="h-8 w-8" aria-hidden="true" />
                      </span>
                      <span className="line-clamp-2 text-xs font-semibold leading-tight text-ink">
                        {rubro.name}
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        )}

        <InspiradoDesktop perfiles={perfiles} />
      </Contenedor>

      <section id="asistente-ia-desktop" aria-label="Asistente IA" className="mt-14">
        <Contenedor>
          <AsistenteIA />
        </Contenedor>
      </section>

      <Contenedor className="mt-14">
        {/* Beneficios de publicar */}
        <Card className="relative overflow-hidden rounded-3xl border-0 bg-gradient-to-br from-noa-brand to-noa-deep p-8 text-white shadow-suave lg:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <h2 className="font-display text-title font-extrabold tracking-tight">
                Beneficios de publicar con nosotros
              </h2>
              <ul className="mt-6 grid gap-5 sm:grid-cols-3">
                {BENEFICIOS.map((beneficio) => (
                  <li key={beneficio.titulo} className="flex gap-3">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/15">
                      <beneficio.icono className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h3 className="font-bold">{beneficio.titulo}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-white/85">{beneficio.texto}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <BotonPublicarServicio
                googleHabilitado={googleHabilitado}
                className={clasesBoton('accent', 'min-h-[52px] px-7')}
              >
                Publicá tu servicio
              </BotonPublicarServicio>
              <ButtonLink
                href="/publica-tu-servicio#planes"
                variante="ghost"
                className="border border-white/35 text-white hover:bg-white/10 hover:text-white"
              >
                Ver planes
              </ButtonLink>
            </div>
          </div>
        </Card>

        {/* Promociones con destinos reales */}
        <div className="mt-6 grid gap-4 lg:grid-cols-4">
          <Link
            href="/publica-tu-servicio#planes"
            className="group rounded-card border border-line-card bg-paper p-5 shadow-card transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-noa-blue/10 text-noa-brand">
              <Star className="h-5 w-5" aria-hidden="true" fill="currentColor" />
            </span>
            <h3 className="mt-4 font-display text-lg font-extrabold text-ink group-hover:text-noa-brand">
              Plan Destacado
            </h3>
            <p className="mt-1 text-sm text-muted">
              Aparecé primero en la home y en las búsquedas. {precioDestacado}.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-noa-brand">
              Ver ofertas <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>

          <div className="rounded-card border border-line-card bg-paper p-5 shadow-card">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-noa-blue/10 text-noa-brand">
              <Megaphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-extrabold text-ink">Publicá tu servicio</h3>
            <p className="mt-1 text-sm text-muted">
              Creá tu perfil gratis, mostrá tu trabajo y recibí consultas por WhatsApp.
            </p>
            <BotonPublicarServicio
              googleHabilitado={googleHabilitado}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-noa-brand hover:text-noa-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
            >
              Empezar gratis <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </BotonPublicarServicio>
          </div>

          <Link
            href="#urgencias-desktop"
            className="group rounded-card border border-line-card bg-paper p-5 shadow-card transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-amber-100 text-amber-700">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-extrabold text-ink group-hover:text-noa-brand">
              Urgencias 24 hs
            </h3>
            <p className="mt-1 text-sm text-muted">
              Guardias de plomería, electricidad y gas. Estamos preparando el servicio.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-noa-brand">
              Ver rubros <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>

          <Link
            href="#asistente-ia-desktop"
            className="group rounded-card border border-line-card bg-paper p-5 shadow-card transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
          >
            <span className="grid h-11 w-11 place-items-center rounded-full bg-noa-blue/10 text-noa-brand">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <h3 className="mt-4 font-display text-lg font-extrabold text-ink group-hover:text-noa-brand">
              Asistente IA
            </h3>
            <p className="mt-1 text-sm text-muted">
              Contale qué necesitás y te orientamos para encontrar al profesional indicado.
            </p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-noa-brand">
              Probar ahora <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        </div>

        {/* Urgencias */}
        <section id="urgencias-desktop" aria-labelledby="urgencias-desktop-titulo" className="mt-14 scroll-mt-32">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-amber-100 text-amber-700">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 id="urgencias-desktop-titulo" className="font-display text-title font-extrabold tracking-tight text-ink">
              Urgencias 24 hs
            </h2>
            <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-amber-800">
              Próximamente
            </span>
          </div>
          <p className="mt-3 max-w-prose text-muted">
            Estamos preparando la guardia de urgencias. Por ahora buscá el profesional del rubro que necesitás.
          </p>
          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {rubrosUrgencia.map((rubro) => (
              <Link
                key={rubro.id}
                href={`/buscar?rubro=${rubro.slug}`}
                className="group flex min-h-[64px] items-center justify-between gap-3 rounded-card border border-line-card bg-paper px-5 shadow-card transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
              >
                <span className="font-bold text-ink group-hover:text-noa-brand">{rubro.name}</span>
                <ArrowRight className="h-5 w-5 shrink-0 text-noa-brand" aria-hidden="true" />
              </Link>
            ))}
            {rubrosUrgencia.length === 0 && (
              <Link
                href="/buscar"
                className="group flex min-h-[64px] items-center justify-between gap-3 rounded-card border border-line-card bg-paper px-5 shadow-card transition-colors hover:border-noa-blue/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
              >
                <span className="font-bold text-ink group-hover:text-noa-brand">Ver profesionales</span>
                <ArrowRight className="h-5 w-5 shrink-0 text-noa-brand" aria-hidden="true" />
              </Link>
            )}
          </div>
        </section>

        {/* Categorías */}
        <section aria-labelledby="titulo-rubros" className="mt-14">
          <CategoriasDesktop rubros={todosLosRubros} />
        </section>

        <AccesosPorProvincia />

        {/* Destacados */}
        <section aria-labelledby="destacados-desktop-titulo" className="mt-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 id="destacados-desktop-titulo" className="font-display text-title font-extrabold tracking-tight text-ink">
                Prestadores destacados
              </h2>
              <p className="mt-1 text-sm text-muted">
                Profesionales elegidos para aparecer primero durante este mes.
              </p>
            </div>
            <Link
              href="/buscar"
              className="inline-flex min-h-[44px] items-center gap-1 text-sm font-bold text-noa-brand hover:text-noa-deep focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-noa-blue/40"
            >
              Ver más <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {destacados.length > 0 ? (
            <div className="mt-6 grid gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {destacados.slice(0, 5).map((perfil) => (
                <TarjetaDestacadoDesktop key={perfil.id} perfil={perfil} />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-card border-2 border-dashed border-noa-blue/30 bg-noa-blue/5 p-10 text-center">
              <h3 className="font-display text-xl font-extrabold text-ink">
                Todavía no hay prestadores destacados
              </h3>
              <p className="mx-auto mt-2 max-w-prose text-muted">
                Si ofrecés un servicio, podés aparecer acá con el Plan Destacado.
              </p>
              <ButtonLink href="/publica-tu-servicio#planes" variante="primary" className="mt-6">
                Conocer el Plan Destacado
              </ButtonLink>
            </div>
          )}
        </section>

        {(indicadores.totalProfesionales >= 10 ||
          indicadores.rubrosConPerfiles >= 10 ||
          indicadores.provinciasConPerfiles >= 10) && (
          <p className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-ink/70" aria-label="Indicadores de confianza">
            {indicadores.totalProfesionales >= 10 && (
              <span>
                <strong className="text-ink">{indicadores.totalProfesionales}</strong>{' '}
                {indicadores.totalProfesionales === 1 ? 'profesional' : 'profesionales'}
              </span>
            )}
            {indicadores.rubrosConPerfiles >= 10 && (
              <span>
                <strong className="text-ink">{indicadores.rubrosConPerfiles}</strong> rubros con profesionales
              </span>
            )}
            {indicadores.provinciasConPerfiles >= 10 && (
              <span>
                <strong className="text-ink">{indicadores.provinciasConPerfiles}</strong> provincias con oferta
              </span>
            )}
          </p>
        )}

        {/* Cómo funciona */}
        <section aria-labelledby="titulo-como-funciona" className="mt-14">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-noa-cyan">Simple</p>
          <h2
            id="titulo-como-funciona"
            className="mt-2 font-display text-title font-extrabold tracking-tight text-ink"
          >
            Cómo funciona
          </h2>
          <ol className="mt-8 grid gap-6 lg:grid-cols-3">
            {PASOS.map((paso, indice) => (
              <li key={paso.titulo} className="flex gap-4 rounded-card border border-line-card bg-paper p-5 shadow-card">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-noa-brand text-base font-extrabold text-white">
                  {indice + 1}
                </span>
                <div>
                  <h3 className="font-bold text-ink">{paso.titulo}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{paso.descripcion}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <div className="mt-14">
          <BloqueAnuncio slot="homeDespuesComoFunciona" />
        </div>
      </Contenedor>

      <InstalarApp />
    </div>
  )
}
