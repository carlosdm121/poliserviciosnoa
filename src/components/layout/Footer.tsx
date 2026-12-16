import Link from 'next/link'
import { ArrowRight, Mail, Phone } from 'lucide-react'

import { enlaceConsultaPortal } from '@/lib/constantes'

/**
 * Pie de página.
 * 
 * Además de los enlaces, tiene que estar el botón de baja: la normativa
 * argentina de comercio electrónico (Ley 25.326 y Resolución 853/AAIP)
 * exige que la baja sea visible en todas las páginas y accesible en no más
 * de dos pasos, sin pedir motivo obligatorio.
 */
export function Footer(): React.ReactElement {
  const anio = new Date().getFullYear()
  const nombrePagina = 'PoliserviciosNOA'

  return (
    <footer className="bg-noa-navy text-noa-silver">
      <div className="mx-auto max-w-6xl px-4 py-14">
        {/* Contacto y alta de profesionales: antes vivían en la barra de
            utilidad del header; acá quedan al final de la página. */}
        <div className="mb-10 flex flex-wrap items-center justify-between gap-3 border-b border-noa-mist/20 pb-8">
          <div className="flex items-center gap-2 sm:gap-4">
            <a
              href={enlaceConsultaPortal()}
              aria-label="Comunicate por WhatsApp"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-noa-blue px-4 text-xs font-semibold text-white transition-colors hover:bg-noa-deep sm:text-sm"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              Comunicate
            </a>
            <a
              href="mailto:poliserviciosnoa@gmail.com"
              className="hidden min-h-[48px] items-center gap-2 text-xs font-medium text-noa-mist transition-colors hover:text-paper sm:inline-flex sm:text-sm"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              poliserviciosnoa@gmail.com
            </a>
          </div>

          <Link
            href="/publica-tu-servicio"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-noa-cyan/40 bg-noa-cyan/10 px-4 text-xs font-semibold text-noa-cyan transition-colors hover:border-noa-cyan/60 hover:bg-noa-cyan/15 sm:text-sm"
            aria-label="Tu espacio web en nuestra página — publicá tu servicio"
          >
            <span className="h-2 w-2 rounded-full bg-noa-cyan" aria-hidden="true" />
            <span className="hidden sm:inline">Tu espacio web en nuestra página</span>
            <span className="sm:hidden">Tu espacio web</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <p className="font-display text-2xl font-extrabold tracking-tight">{nombrePagina}</p>
            <p className="mt-3 text-sm leading-relaxed text-noa-mist">
              Encontrás al profesional que necesitás en tu zona y lo contactás directo por WhatsApp.
              Sin intermediarios ni comisiones.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-noa-mist">Provincias</h2>
            <ul className="mt-4 space-y-1">
              <li>
                {/* Las 24 provincias viven en la home: un listado completo acá
                    alargaba el pie de todas las páginas. */}
                <Link
                  href="/#titulo-provincias"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Buscá por provincia
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-noa-mist">Profesionales</h2>
            <ul className="mt-4 space-y-1">
              <li>
                <Link
                  href="/publica-tu-servicio"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Publicá tu servicio
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Entrá a tu panel
                </Link>
              </li>
              <li>
                <Link
                  href="/ayuda"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Centro de ayuda
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-noa-mist">Legal</h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 lg:block lg:space-y-1">
              <li>
                <Link
                  href="/terminos"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Términos y condiciones
                </Link>
              </li>
              <li>
                <Link
                  href="/privacidad"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Privacidad
                </Link>
              </li>
              <li>
                <Link
                  href="/politica-de-pagos"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Política de pagos
                </Link>
              </li>
              <li>
                <Link
                  href="/baja"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Darme de baja
                </Link>
              </li>
              <li>
                <Link
                  href="/arrepentimiento"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Botón de arrepentimiento
                </Link>
              </li>
              <li>
                <Link
                  href="/libro-de-quejas"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Libro de quejas
                </Link>
              </li>
            </ul>
          </div>

          <div className="border-t border-noa-mist/20 py-6 md:col-span-full">
            <div className="mx-auto max-w-6xl space-y-3 text-xs text-noa-mist">
              <p>© {anio} {nombrePagina}. Hecho en Tucumán, Argentina.</p>
              <p>
                {nombrePagina} conecta clientes y profesionales.{' '}
                <Link href="/terminos" className="underline hover:text-noa-cyan">
                  Leé los Términos
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}