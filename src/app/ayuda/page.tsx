import Link from 'next/link'
import { Card } from '@/components/ui/Card'

export const metadata = {
  title: 'Centro de ayuda',
  robots: { index: false, follow: false },
}
export const dynamic = 'force-dynamic'

/**
 * Centro de ayuda.
 *
 * Preguntas frecuentes separadas por audiencia (cliente y profesional),
 * buscables con un filtro de texto que oculta lo que no coincide. No hay
 * base de datos acá: es contenido estático que lee cualquiera, incluso sin
 * sesión, porque la ayuda no debe requerir entrada.
 */

const FRECUENTES = [
  {
    tema: 'Clientes',
    pregunta: '¿Cómo contacto a un profesional?',
    respuesta:
      'Entrá a su perfil, tocá el botón verde de WhatsApp y se te abre la conversación con el mensaje ya escrito: “Hola, te vi en PoliserviciosNOA y me interesa tu servicio, quiero solicitar tus servicios”.',
  },
  {
    tema: 'Clientes',
    pregunta: '¿Los corazones de confianza son estrellas?',
    respuesta:
      'No. Cada cliente puede dejar un corazón a un profesional solo después de haberlo contactado por WhatsApp. No hay puntuación del 1 al 5: el corazón es un voto de confianza, no una reseña.',
  },
  {
    tema: 'Clientes',
    pregunta: '¿Puedo reclamar si el profesional no se presentó?',
    respuesta:
      'Sí. Si ya lo contactaste por WhatsApp, podés hacer un reclamo desde su perfil. El equipo lo revisa y, si se acumulan varios reclamos validados, el perfil puede ser suspendido.',
  },
  {
    tema: 'Profesionales',
    pregunta: '¿Qué significa “WhatsApp verificado”?',
    respuesta:
      'Es una insignia opcional. Significa que el profesional demostró que controla ese número de WhatsApp abriendo un enlace que le enviamos a ese mismo número. No es verificación de identidad ni de antecedentes: solo probamos que el número es suyo. Tu perfil se publica igual con el email verificado.',
  },
  {
    tema: 'Profesionales',
    pregunta: '¿Cómo verifico mi número de WhatsApp?',
    respuesta:
      'Es opcional. Si querés la insignia, escribinos desde /soporte y te enviamos un enlace a tu número: lo abrís desde ese mismo WhatsApp y quedás verificado. No hay códigos para copiar ni documentos para subir.',
  },
  {
    tema: 'Profesionales',
    pregunta: '¿Por qué mi perfil no aparece en la búsqueda?',
    respuesta:
      'Un perfil aparece solo si tiene email verificado, al menos una foto, y rubro principal, ciudad y descripción completos. Revisá cuál falta en tu panel.',
  },
  {
    tema: 'Profesionales',
    pregunta: '¿Cuánto cuesta publicar?',
    respuesta:
      'Nada. Publicar es totalmente gratis: no hay suscripción, no hay comisiones y la plataforma no cobra por aparecer en las búsquedas.',
  },
  {
    tema: 'Profesionales',
    pregunta: '¿Cómo doy de baja mi suscripción?',
    respuesta:
      'Si contrataste la suscripción mensual anterior, podés cancelar la renovación desde tu panel, sección Mi plan. Tu perfil sigue publicado gratis aunque la canceles o venza.',
  },
  {
    tema: 'Todos',
    pregunta: '¿Quién responde los tickets de soporte?',
    respuesta:
      'El equipo de PoliserviciosNOA. Abrí un ticket desde /soporte y te llegará un email con el número de trámite. Las respuestas se envían por email al mismo correo con el que abriste el ticket.',
  },
  {
    tema: 'Todos',
    pregunta: '¿La plataforma garantiza el trabajo de los profesionales?',
    respuesta:
      'No. PoliserviciosNOA es un intermediario: conecta clientes y profesionales, pero no presta servicios ni responde por el trabajo de cada uno. El contrato es entre vos y el profesional.',
  },
]

function filtrar(texto: string) {
  const q = texto.toLowerCase()

  return FRECUENTES.filter(
    (item) =>
      item.pregunta.toLowerCase().includes(q) ||
      item.respuesta.toLowerCase().includes(q) ||
      item.tema.toLowerCase().includes(q),
  )
}

export default async function CentroAyuda({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const q = typeof sp.q === 'string' ? sp.q : ''
  const resultados = filtrar(q)

  return (
    <div className="mx-auto max-w-[760px] px-4 py-8">
      <nav className="bg-[linear-gradient(180deg,#050B1A,#0A1F4D)] py-3 mb-8">
        <div className="mx-auto max-w-6xl px-4">
          <h1 className="text-2xl font-extrabold text-white">Centro de ayuda</h1>
        </div>
      </nav>

      <Card className="p-6 sm:p-8">
      <p className="mt-2 text-base leading-relaxed text-ink/90">
        Preguntas frecuentes para clientes y profesionales. Si no encontrás lo
        que buscás, abrí un <Link href="/soporte">ticket de soporte</Link>.
      </p>

      <form className="mt-6" action="#" method="GET">
        <label className="block mb-2 font-bold uppercase text-sm">
          Buscá en la ayuda
        </label>
        <input
          name="q"
          value={q}
          className="campo w-full max-w-md"
          placeholder="Escribí tu duda…"
        />
      </form>

      {q && resultados.length === 0 && (
        <div className="mt-4 tarjeta p-4 text-muted">
          No encontramos nada que coincida con “{q}”.
        </div>
      )}

      <ul className="mt-6 space-y-3">
        {resultados.map((item) => (
          <li key={item.pregunta} className="tarjeta p-5">
            <p className="etiqueta mb-2">{item.tema}</p>
            <p className="font-black text-lg">{item.pregunta}</p>
            <p className="mt-2 leading-relaxed">{item.respuesta}</p>
          </li>
        ))}
        {resultados.length === 0 && !q && (
          <li className="tarjeta p-6 text-muted">Seleccioná un tema o buscá arriba.</li>
        )}
      </ul>
      </Card>
    </div>
  )
}
