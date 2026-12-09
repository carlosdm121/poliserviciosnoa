import type { Metadata } from 'next'

import { ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { NOMBRE_PAGINA } from '@/lib/constantes'

/**
 * Landing de captación de profesionales.
 *
 * Se vende en una pantalla: qué gana el profesional, que publicar es gratis,
 * cómo se empieza en 4 pasos y qué significa "WhatsApp verificado".
 *
 * Open Graph incluye una imagen para que, al compartir el link en WhatsApp o
 * Instagram, se vea una tarjeta atractiva y no un texto suelto.
 */

const TEXTO_GRATIS =
  'Totalmente gratis, Recuerda no Transferis dinero a nadie, nuestro alojamiento es gratuito!'

export async function generateMetadata(): Promise<Metadata> {
  const descripcion =
    'Publicá tu servicio en PoliserviciosNOA. Contactá directo por WhatsApp, ' +
    'sin comisiones ni intermediarios. Verificá tu número en 1 minuto, sin ' +
    'subir documentos ni fotos.'

  return {
    title: `Publicá tu servicio | ${NOMBRE_PAGINA}`,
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

export default function PaginaPublicaTuServicio(): React.ReactElement {
  return (
    <>
      {/* ------------------------------------------------------------------
       * Hero: el profesional es el protagonista, no un título centrado.
       * ---------------------------------------------------------------- */}
      <section className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:py-20">
          <SectionTitle
            etiqueta="Para profesionales y oficios"
            titulo={
              <>
                Tu servicio,<br />
                visible en tu zona.<br />
                <span className="whitespace-nowrap">Sin comisiones.</span>
              </>
            }
            como="h1"
            classNameTitulo="text-white"
          />

          <p className="mt-6 max-w-2xl text-2xl md:text-3xl leading-relaxed text-[#C7D6F2]">
            Publicá tu perfil, recibí consultas directo por WhatsApp y crecí
            sin intermediarios que se lleven un porcentaje de cada cobro.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:max-w-xl">
            <ButtonLink href="/registro">Empezar gratis</ButtonLink>
            <ButtonLink href="/buscar" variante="secondary">
              Ver quiénes ya están
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------------
       * Propuesta de valor: qué gana el profesional.
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <SectionTitle etiqueta="Beneficios" titulo="Qué tenés al publicar" />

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
              titulo: 'WhatsApp verificado',
              texto:
                'Confirmás que el número es tuyo en un minuto, sin subir DNI ' +
                'ni fotos. Eso genera confianza para quien te contrata.',
            },
          ].map((item, i) => (
            <Card as="li" key={i} className="rounded-2xl border border-line bg-white p-5 sm:p-8 shadow-sm">
              <p className="text-card font-bold text-ink">{item.titulo}</p>
              <p className="mt-3 leading-relaxed text-muted">{item.texto}</p>
            </Card>
          ))}
        </ul>
      </section>

      {/* ------------------------------------------------------------------
       * Gratis: el recuadro que reemplaza al precio.
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <Card className="rounded-2xl border border-line bg-gradient-to-br from-noa-navy to-noa-blue p-8 text-white shadow-md sm:p-10">
          <h2 className="text-title font-extrabold tracking-tight">Cuánto cuesta</h2>

          <p className="mt-6 max-w-prose text-2xl font-black leading-snug sm:text-3xl">
            {TEXTO_GRATIS}
          </p>
        </Card>
      </section>

      {/* ------------------------------------------------------------------
       * Cómo funciona: 4 pasos.
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <SectionTitle etiqueta="En 4 pasos" titulo="Cómo se hace" />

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
              titulo: 'Verificá tu WhatsApp',
              texto:
                'Te mandamos un enlace a tu número. Lo abrís desde ese mismo ' +
                'WhatsApp y ya: verificado en 1 minuto, sin subir documentos.',
            },
            {
              paso: '4',
              titulo: 'Publicá gratis',
              texto:
                'Con el perfil completo y tu WhatsApp verificado, tu servicio ' +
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
        <SectionTitle etiqueta="Dudas" titulo="Preguntas frecuentes" />

        <dl className="mt-10 space-y-6 divide-y divide-line border-y border-line-card">
          <div className="pt-6 first:pt-0">
            <dt className="font-bold text-ink">¿Qué significa «WhatsApp verificado»?</dt>
            <dd className="mt-2 leading-relaxed text-muted">
              Significa que confirmaste que el número de WhatsApp es tuyo. Te
              enviamos un enlace a ese número y lo abrís desde el mismo
              WhatsApp. No pedimos DNI, fotos ni reconocimiento facial: lo que
              se verifica es la titularidad del número, no la identidad civil.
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
       * Testimonios (placeholders).
       * ---------------------------------------------------------------- */}
      <section className="mx-auto max-w-6xl border-t border-line-card px-4 py-16">
        <SectionTitle etiqueta="Testimonios" titulo="Lo que dicen" />
        <p className="mt-4 text-muted">
          Testimonios de los primeros profesionales. Reemplazá con casos reales
          antes de lanzar.
        </p>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card as="li" key={i} className="p-5">
              <p className="leading-relaxed text-muted">
                «PoliserviciosNOA me trajo los primeros clientes sin tener que
                pagar comisiones. El contacto es directo y rápido.»
              </p>
              <p className="mt-4 font-bold text-ink">Profesional • Rubro ejemplo</p>
            </Card>
          ))}
        </ul>
      </section>

      {/* ------------------------------------------------------------------
       * CTA final.
       * ---------------------------------------------------------------- */}
      <section className="bg-ink py-20 text-paper">
        <div className="mx-auto max-w-6xl px-4">
          <Card className="border-paper/15 bg-paper/5 p-8 text-center text-paper sm:p-12">
            <h2 className="text-title font-extrabold tracking-tight">¿Empezamos?</h2>
            <p className="mx-auto mt-4 max-w-prose text-lg leading-relaxed text-paper/85">
              Creá tu cuenta gratis, completá tu perfil y verificá tu WhatsApp.
              Publicar no cuesta nada y no hay comisiones.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <ButtonLink href="/registro" variante="accent">
                Crear mi cuenta
              </ButtonLink>
              <ButtonLink
                href="/buscar"
                variante="ghost"
                className="border border-paper/40 text-paper hover:bg-paper/10 hover:text-paper"
              >
                Buscar profesionales
              </ButtonLink>
            </div>
          </Card>
        </div>
      </section>
    </>
  )
}
