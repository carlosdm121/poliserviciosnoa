import Link from 'next/link'

import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'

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
    <footer className="bg-noa-navy text-noa-ink">
      <div className="mx-auto max-w-6xl px-4 py-14">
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
              {PROVINCIAS_LISTA.map((provincia) => (
                <li key={provincia}>
                  <Link
                    href={`/${PROVINCIAS[provincia].slug}`}
                    className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                  >
                    {PROVINCIAS[provincia].nombre}
                  </Link>
                </li>
              ))}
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
                  Entrar a mi panel
                </Link>
              </li>
              <li>
                <Link
                  href="/ayuda"
                  className="inline-flex min-h-[36px] items-center text-sm text-noa-mist/80 transition-colors hover:text-noa-cyan"
                >
                  Ayuda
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

          <div className="border-t border-noa-navy/10 px-4 py-6">
            <div className="mx-auto max-w-6xl space-y-3 text-xs text-noa-mist">
              <p>© {anio} {nombrePagina}. Hecho en Tucumán, Argentina.</p>
              <p>
                {nombrePagina} es un intermediario: no prestamos servicios ni respondemos por el
                trabajo de los profesionales. La plataforma verifica que el número de WhatsApp exista,
                no verifica la identidad del profesional.
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}