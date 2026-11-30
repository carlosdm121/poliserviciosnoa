import { Card } from '@/components/ui/Card'

export type SeccionLegal = {
  /** Título de la sección. */
  titulo: string
  /** Párrafos de la sección, en orden. */
  parrafos: string[]
}

export type Props = {
  /** Título de la página (va en el <h1>). */
  titulo: string
  /** Fecha que se muestra como "Última actualización". */
  ultimaActualizacion: string
  /** Secciones del documento. */
  secciones: SeccionLegal[]
  /** Puntos que debe revisar un abogado antes de publicar. */
  puntosAbogado: string[]
}

/**
 * Layout compartido de los documentos legales (/terminos, /privacidad,
 * /politica-de-pagos).
 *
 * Estilo NOA: header navy corto, título blanco, contenido en card blanca
 * centrada (máx. 760px), texto legible 16-17px, enlaces en azul.
 */
export function PaginaLegal({
  titulo,
  ultimaActualizacion,
  secciones,
  puntosAbogado,
}: Props): React.ReactElement {
  return (
    <div className="mx-auto max-w-[760px] px-4 py-8">
      {/* Header navy corto con título */}
      <nav className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] py-3 mb-8">
        <div className="mx-auto max-w-6xl px-4">
          <h1 className="text-2xl font-extrabold text-white">{titulo}</h1>
        </div>
      </nav>

      {/* Contenido en card blanca */}
      <Card className="mb-8 p-6 sm:p-8">
        <h1 className="mb-4 text-display font-extrabold tracking-tight text-ink">
          {titulo}
        </h1>

        <p className="mb-4 text-sm text-muted">
          Última actualización: {ultimaActualizacion}
        </p>

        {secciones.map((seccion) => (
          <section key={seccion.titulo} className="mb-8">
            <h2 className="mb-3 text-2xl font-extrabold tracking-tight text-ink">
              {seccion.titulo}
            </h2>
            <div className="space-y-4 text-base leading-relaxed text-ink/90">
              {seccion.parrafos.map((parrafo, i) => (
                <p key={i}>{parrafo}</p>
              ))}
            </div>
          </section>
        ))}

        <div className="mt-14 border-t border-line pt-8">
          <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink">
            Para revisar con el abogado antes de publicar
          </h3>
          <ul className="list-disc space-y-2 pl-6 text-sm leading-relaxed text-muted">
            {puntosAbogado.map((punto, i) => (
              <li key={i}>{punto}</li>
            ))}
          </ul>
        </div>
      </Card>
    </div>
  )
}