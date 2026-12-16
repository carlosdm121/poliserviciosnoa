import type { Metadata } from 'next'
import Link from 'next/link'

import { BotonPublicarServicio } from '@/components/auth/ModalPublicarOficio'
import { Card } from '@/components/ui/Card'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { NOMBRE_PAGINA, WHATSAPP_PORTAL_NUMERO } from '@/lib/constantes'
import { env } from '@/lib/env'
import { obtenerCatalogoPerfil } from '@/services/catalogo'
import { obtenerRubrosTop } from '@/services/catalogo'
import { promoFundadorVigente, diasPromoFundador, formatearFinPromo, PRECIOS } from '@/lib/precios'
import { formatArs } from '@/lib/dinero'
import { ComparadorComisiones } from '@/components/busqueda/ComparadorComisiones'
import { AyudaWhatsAppFlotante } from '@/components/busqueda/AyudaWhatsAppFlotante'

/**
 * Landing de captación de profesionales.
 *
 * Se vende en una pantalla: qué gana el profesional, que publicar es gratis,
 * cómo se empieza en 4 pasos y cómo se confirma el email.
 *
 * Open Graph incluye una imagen para que, al compartir el link en WhatsApp o
 * Instagram, se vea una tarjeta atractiva y no un texto suelto.
 */

const TEXTO_GRATIS =
  'Totalmente gratis. Nadie de PoliserviciosNOA te va a pedir una transferencia ' +
  'para darte de alta ni para verificar tu cuenta.'

const GOOGLE_HABILITADO = Boolean(env.google.clientId && env.google.clientSecret)

// TODO: cargar testimonios reales. Sin testimonios, la sección no se muestra.
const TESTIMONIOS: { texto: string; autor: string }[] = []

export async function generateMetadata(): Promise<Metadata> {
  const descripcion =
    'Publicá tu servicio en PoliserviciosNOA. Contactá directo por WhatsApp, ' +
    'sin comisiones ni intermediarios. Creá tu cuenta gratis y publicá tu ' +
    'perfil en minutos, sin subir documentos.'

  return {
    title: 'Publicá tu servicio',
    description: descripcion,
    alternates: { canonical: '/publica-tu-servicio' },
    openGraph: {
      type: 'website',
      locale: 'es_AR',
      siteName: NOMBRE_PAGINA,
      title: `Publicá tu servicio en ${NOMBRE_PAGINA}`,
      description: descripcion,
      url: '/publica-tu-servicio',
      images: [
        {
          url: '/og-publica-tu-servicio.png',
          width: 1200,
          height: 630,
          alt: 'Publicá tu servicio en PoliserviciosNOA',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `Publicá tu servicio en ${NOMBRE_PAGINA}`,
      description: descripcion,
      images: ['/og-publica-tu-servicio.png'],
    },
    robots: { index: true, follow: true },
  }
}

export const dynamic = 'force-dynamic'

export default async function PaginaPublicaTuServicio(): Promise<React.ReactElement> {
  const [{ grupos }, rubrosTop] = await Promise.all([
    obtenerCatalogoPerfil(),
    obtenerRubrosTop(6),
  ])

  const promoVigente = promoFundadorVigente()
  const diasRestantes = diasPromoFundador()
  const finPromoFormateado = formatearFinPromo()

  return (
    <>
      {/* ------------------------------------------------------------------
       * Promo "Socios fundadores" - franja superior visible
       * ---------------------------------------------------------------- */}
      {promoVigente && (
        <section
          className="bg-gradient-to-r from-noa-navy via-noa-blue to-noa-cyan text-white py-3"
          role="status"
          aria-live="polite"
        >
          <div className="mx-auto max-w-6xl px-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-sm">
            <span className="font-semibold">
              🎁 Promoción Socios Fundadores: <strong>Gratis hasta el {finPromoFormateado}</strong> ({diasRestantes} día{diasRestantes !== 1 ? 's' : ''} restantes)
            </span>
            <span className="text-xs opacity-80">Sin cupos falsos ni contadores inventados</span>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------
       * Hero: el profesional es el protagonista, no un título centrado.
       * ---------------------------------------------------------------- */}
      <section className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-20">
          <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Tu servicio,<br />
            visible en tu zona.<br />
            <span className="text-noa-cyan whitespace-nowrap">Sin comisiones.</span>
          </h1>

          <p className="mt-6 max-w-2xl text-2xl md:text-3xl leading-relaxed text-[#C7D6F2]">
            Publicá tu perfil, recibí consultas directo por WhatsApp y crecí
            sin intermediarios que se lleven un porcentaje de cada cobro.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:max-w-xl">
            <BotonPublicarServicio
              googleHabilitado={GOOGLE_HABILITADO}
              className="min-h-[48px] px-6 rounded-full bg-noa-blue text-white font-bold inline-flex items-center justify-center transition-colors hover:bg-noa-blue/90"
            >
              Empezar gratis
            </BotonPublicarServicio>
            <Link
              href="/buscar"
              className="min-h-[48px] px-6 rounded-full border border-line bg-white text-ink font-bold inline-flex items-center justify-center transition-colors hover:bg-surface"
            >
              Ver quiénes ya están
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
       * Chips de oficio: rubros más usados + "Otro rubro"
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="oficios-titulo">
        <h2 id="oficios-titulo" className="text-title font-extrabold tracking-tight text-center text-ink">
          Empezá por tu oficio
        </h2>
        <p className="mt-2 text-center text-muted max-w-xl mx-auto">
          Elegí tu rubro principal y saltá directo al registro con él preseleccionado.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {rubrosTop.map((rubro) => (
            <Link
              key={rubro.slug}
              href={`/registro?rubro=${rubro.slug}`}
              className="min-h-[48px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 border border-line bg-white text-ink hover:bg-surface transition-colors"
            >
              {rubro.nombre}
              {rubro.cantidad > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-medium bg-noa-blue/10 text-noa-blue rounded-full">
                  {rubro.cantidad}
                </span>
              )}
            </Link>
          ))}
          <Link
            href="/registro"
            className="min-h-[48px] px-5 rounded-full text-sm font-semibold inline-flex items-center justify-center gap-2 border border-dashed border-line bg-white text-ink hover:bg-surface transition-colors"
          >
            Otro rubro
          </Link>
        </div>
      </section>

      {/* ------------------------------------------------------------------
       * Propuesta de valor: qué gana el profesional.
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-title font-extrabold tracking-tight text-center text-ink">Qué tenés al publicar</h2>

        <ul className="mt-10 grid gap-6 sm:grid-cols-3">
          {[
            {
              titulo: 'Contactos directos por WhatsApp',
              texto:
                'Los clientes te escriben desde la card y el perfil público, ' +
                'con un mensaje predefinido. Nadie interviene en la conversación.',
            },
            {
              titulo: 'Sin comisiones',
              texto:
                'Publicar es gratis y te quedás con todo lo que cobrás por ' +
                'tus servicios. La plataforma no se lleva nada.',
            },
            {
              titulo: 'Publicación simple',
              texto:
                'Confirmás tu email con un enlace y tu perfil queda visible. ' +
                'Sin subir DNI ni fotos de documentos.',
            },
          ].map((item, i) => (
            <li key={i}>
              <div className="rounded-2xl border border-line bg-white p-5 sm:p-8 shadow-sm">
                <p className="text-card font-bold text-ink">{item.titulo}</p>
                <p className="mt-3 leading-relaxed text-muted">{item.texto}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ------------------------------------------------------------------
       * Comparador de comisiones: app 20% vs PoliserviciosNOA $0
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="comparador-titulo">
        <h2 id="comparador-titulo" className="text-title font-extrabold tracking-tight text-center text-ink">
          ¿Cuánto te ahorrás vs. apps con comisión?
        </h2>
        <p className="mt-2 text-center text-muted max-w-xl mx-auto">
          La mayoría de las apps se quedan con el 20% de cada trabajo. Acá te quedás con todo.
        </p>

        <ComparadorComisiones />
      </section>

      {/* ------------------------------------------------------------------
       * Promo "Socios fundadores" - también acá como recordatorio
       * ---------------------------------------------------------------- */}
      {promoFundadorVigente() && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="rounded-2xl border border-noa-blue/30 bg-gradient-to-br from-noa-navy/5 to-noa-blue/5 p-8 text-center sm:p-10">
            <h2 className="text-title font-extrabold tracking-tight text-ink">Promoción Socios Fundadores</h2>
            <p className="mt-4 max-w-prose text-lg leading-relaxed text-muted">
              Publicá gratis <strong>hasta el {formatearFinPromo()}</strong>. Después, el precio lo define el directorio: hoy NO está definido.
            </p>
            <p className="mt-2 text-sm font-semibold text-noa-blue">
              {diasPromoFundador()} día{diasPromoFundador() !== 1 ? 's' : ''} para sumarte como socio fundador
            </p>
            <p className="mt-6 text-sm text-muted">
              Sin cuotas ocultas, sin contadores falsos de cupos, sin letra chica.
            </p>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------------
       * Cómo funciona: 4 pasos.
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-title font-extrabold tracking-tight text-center text-ink">Cómo se hace</h2>

        <ol className="mt-12 space-y-10">
          {[
            {
              paso: '1',
              titulo: 'Creá tu cuenta',
              texto:
                'Registrate con email y contraseña. Es gratis y no pide documentos.',
            },
            {
              paso: '2',
              titulo: 'Completá tu perfil',
              texto:
                'Rubro principal, ciudad, descripción, fotos y matrícula si tu ' +
                'oficio la exige.',
            },
            {
              paso: '3',
              titulo: 'Confirmá tu email',
              texto:
                'Te mandamos un enlace al correo con el que te registraste. Lo ' +
                'abrís y listo; mientras tanto ya podés entrar a tu panel.',
            },
            {
              paso: '4',
              titulo: 'Publicá gratis',
              texto:
                'Con el perfil completo y el email confirmado, tu servicio ' +
                'aparece en las búsquedas de tu zona y rubro. Sin pagar nada.',
            },
          ].map((paso, i) => (
            <li key={i} className="flex flex-col items-start gap-6 sm:flex-row">
              <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-noa-blue text-xl font-bold text-white">
                {paso.paso}
              </span>
              <div>
                <p className="text-card font-bold text-ink">{paso.titulo}</p>
                <p className="mt-2 leading-relaxed text-muted">{paso.texto}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ------------------------------------------------------------------
       * Preguntas frecuentes.
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-title font-extrabold tracking-tight text-center text-ink">Preguntas frecuentes</h2>

        <dl className="mt-10 space-y-6 divide-y divide-line border-y border-line-card">
          <div className="pt-6 first:pt-0">
            <dt className="font-bold text-ink">¿Qué significa «WhatsApp verificado»?</dt>
            <dd className="mt-2 leading-relaxed text-muted">
              Es una insignia opcional: tu perfil se publica igual con el email
              verificado. Significa que confirmaste que el número de WhatsApp es
              tuyo. No pedimos DNI, fotos ni reconocimiento facial: lo que se
              verifica es la titularidad del número, no la identidad civil.
            </dd>
          </div>
          <div className="pt-6">
            <dt className="font-bold text-ink">¿Cuánto cuesta publicar?</dt>
            <dd className="mt-2 leading-relaxed text-muted">
              Nada. Publicar es totalmente gratis: no hay suscripción, no hay
              comisiones y la plataforma no cobra por aparecer en las
              búsquedas.
            </dd>
          </div>
          <div className="pt-6">
            <dt className="font-bold text-ink">¿Puedo darme de baja cuando quiera?</dt>
            <dd className="mt-2 leading-relaxed text-muted">
              Sí. Podés despublicar tu perfil o eliminar tu cuenta cuando
              quieras, sin penalidad y sin costo.
            </dd>
          </div>
          <div className="pt-6">
            <dt className="font-bold text-ink">¿Tengo que transferir dinero a alguien?</dt>
            <dd className="mt-2 leading-relaxed text-muted">
              No. Publicar es gratis y nadie de la plataforma te va a pedir una
              transferencia para darte de alta, para «verificar» tu cuenta ni
              para destacar tu perfil.
            </dd>
          </div>
          <div className="pt-6">
            <dt className="font-bold text-ink">¿Mis datos están seguros?</dt>
            <dd className="mt-2 leading-relaxed text-muted">
              Tu número de WhatsApp se guarda en claro solo para que los
              clientes te puedan escribir, y hasheado para detectar duplicados.
              No pedimos ni guardamos DNI ni datos biométricos.
            </dd>
          </div>
        </dl>
      </section>

      {/* ------------------------------------------------------------------
       * Testimonios: solo con casos reales. Sin testimonios cargados no se
       * muestra la sección; nunca se rellena con casos inventados.
       * ---------------------------------------------------------------- */}
      {TESTIMONIOS.length > 0 && (
        <section className="mx-auto max-w-6xl border-t border-line-card px-4 py-16">
          <h2 className="text-title font-extrabold tracking-tight text-center text-ink">Lo que dicen</h2>

          <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {TESTIMONIOS.map((testimonio, i) => (
              <li key={i}>
                <div className="rounded-2xl border border-line bg-white p-5">
                  <p className="leading-relaxed text-muted">«{testimonio.texto}»</p>
                  <p className="mt-4 font-bold text-ink">{testimonio.autor}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ------------------------------------------------------------------
       * Sección de planes (id="planes")
       * ---------------------------------------------------------------- */}
      <section id="planes" className="mx-auto max-w-6xl px-4 py-16" aria-labelledby="planes-titulo">
        <h2 id="planes-titulo" className="text-title font-extrabold tracking-tight text-center text-ink">
          Elegí tu plan
        </h2>
        <p className="mt-2 text-center text-muted max-w-2xl mx-auto">
          Publicar es gratis. El plan Destacado es opcional para quienes quieren más visibilidad.
        </p>

        <div className="mt-12 grid gap-8 lg:grid-cols-2 max-w-4xl mx-auto">
          {/* Plan Básico */}
          <article className="relative rounded-2xl border border-line bg-white p-8 shadow-sm">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-700">
                Recomendado para empezar
              </span>
            </div>
            <h3 className="text-title font-extrabold tracking-tight text-center text-ink">Básico</h3>
            <p className="mt-2 text-center text-2xl font-black text-ink">Gratis</p>
            <p className="mt-1 text-center text-sm text-muted">hasta el {formatearFinPromo()}</p>

            <ul className="mt-8 space-y-4" role="list">
              {[
                'Perfil completo con fotos, descripción y datos de contacto',
                'Contacto directo por WhatsApp (sin intermediarios)',
                'Verificación simple por email para publicar',
                'Aparece en búsquedas por rubro, ciudad y provincia',
                'Sin comisiones por trabajo ni por contacto',
                'Panel de métricas: visitas, clics y corazones',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <svg className="h-5 w-5 shrink-0 text-green-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                  </svg>
                  <span className="text-sm text-muted">{item}</span>
                </li>
              ))}
            </ul>

            <BotonPublicarServicio
              googleHabilitado={GOOGLE_HABILITADO}
              className="mt-8 block min-h-[48px] w-full rounded-full bg-noa-blue text-white font-bold inline-flex items-center justify-center transition-colors hover:bg-noa-blue/90"
            >
              Empezar gratis
            </BotonPublicarServicio>
          </article>

          {/* Plan Destacado */}
          <article className="relative rounded-2xl border-2 border-noa-blue bg-white p-8 shadow-sm">
            <div className="absolute -top-3 left-1/2 -translate-x-1/2">
              <span className="inline-flex items-center gap-1 rounded-full bg-noa-blue px-3 py-1 text-xs font-bold text-white">
                <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.18-3.25L12 2z"/>
                </svg>
                Plan Destacado
              </span>
            </div>
            <h3 className="text-title font-extrabold tracking-tight text-center text-ink">Destacado</h3>
            <p className="mt-2 text-center text-2xl font-black text-noa-blue">{formatArs(PRECIOS.destacado.monto)}/mes</p>

            <ul className="mt-8 space-y-4" role="list">
              {[
                'Todo lo del plan Básico',
                'Cartel en la portada (home) y en cada provincia',
                'Aparece primero en búsquedas (máx. 3 por página)',
                'Etiqueta visible "Destacado" en tu tarjeta',
                'Rotación justa: orden aleatorio por día entre todos los destacados',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-3">
                  <svg className="h-5 w-5 shrink-0 text-noa-blue" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14l-5-4.87 6.18-3.25L12 2z"/>
                  </svg>
                  <span className="text-sm text-muted">{item}</span>
                </li>
              ))}
            </ul>

            <a
              href={`https://wa.me/${WHATSAPP_PORTAL_NUMERO}?text=${encodeURIComponent(`Hola, quiero el plan Destacado. Mi perfil: ${typeof window !== 'undefined' ? window.location.origin : ''}/panel/perfil`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 block min-h-[48px] w-full rounded-full bg-green-500 text-white font-bold inline-flex items-center justify-center gap-2 transition-colors hover:bg-green-600"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.247-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414z"/>
                <path fillRule="evenodd" d="M22.765 3.362a.616.616 0 0 1 .131.123l1.794 2.382a.615.615 0 0 1-.114.913l-4.807 2.62a49.412 49.412 0 0 1-3.272.375c-.083.003-.167.004-.25.006-.435.015-.872.03-1.31.047-.434.017-.868.034-1.302.05-.433.018-.868.032-1.305.05-.218.01-.436.018-.656.026-.44.017-.88.032-1.328.05l-.727.03a.62.62 0 0 1-.592-.37l-1.625-4.127a.62.62 0 0 1 .544-.923c.053-.012.107-.02.16-.03.219-.037.44-.067.66-.097.221-.031.44-.067.66-.104.22-.038.44-.074.66-.112.045-.008.09-.013.136-.017.09-.009.179-.015.27-.016.09-.002.18-.003.27-.004.09 0 .179 0 .269.003.09.004.18.01.27.017.19.03.38.074.57.12.43.104.86.22 1.294.352.43.13.86.273 1.293.42.434.15.868.305 1.303.463l2.026 1.105a.62.62 0 0 0 .697-.129l3.17-5.496a.615.615 0 0 1 .913-.114l2.383 1.793a.615.615 0 0 1 .124.13c.075.075.13.16.17.255l1.527 4.08a.615.615 0 0 1-.037.558l-.56.56a.62.62 0 0 1-.63.26c-.134-.002-.27-.01-.405-.024a50.022 50.022 0 0 0-2.57-.953l-1.582-.867a.62.62 0 0 1-.37-.456l-.535-1.44a.62.62 0 0 1 .26-.692l1.6-4.02a.62.62 0 0 1 .772-.504c.147-.01.296-.01.445-.01.15 0 .298.002.445.01.09.002.18.004.27.005a.615.615 0 0 1 .25.125l1.794 2.382a.616.616 0 0 1-.113.913z" clipRule="evenodd"/>
              </svg>
              Quiero el plan Destacado
            </a>
          </article>
        </div>
      </section>

      {/* ------------------------------------------------------------------
       * CTA final.
       * ---------------------------------------------------------------- */}
      <section className="bg-ink py-20 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <div className="border border-white/15 bg-white/5 p-8 text-center sm:p-12">
            <h2 className="text-title font-extrabold tracking-tight">¿Empezamos?</h2>
            <p className="mx-auto mt-4 max-w-prose text-lg leading-relaxed text-white/85">
              Creá tu cuenta gratis, completá tu perfil y confirmá tu email.
              Publicar no cuesta nada y no hay comisiones.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <BotonPublicarServicio
                googleHabilitado={GOOGLE_HABILITADO}
                className="min-h-[48px] px-6 rounded-full bg-white text-ink font-bold inline-flex items-center justify-center transition-colors hover:bg-white/90"
              >
                Crear mi cuenta
              </BotonPublicarServicio>
              <Link
                href="/buscar"
                className="min-h-[48px] px-6 rounded-full border border-white/40 text-white font-bold inline-flex items-center justify-center transition-colors hover:bg-white/10"
              >
                Buscar profesionales
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
       * Botón flotante de ayuda WhatsApp (solo en esta página)
       * ---------------------------------------------------------------- */}
      <AyudaWhatsAppFlotante />
    </>
  )
}