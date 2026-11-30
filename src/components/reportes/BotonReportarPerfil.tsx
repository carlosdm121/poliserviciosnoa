'use client'

import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Select, Textarea } from '@/components/ui/Input'

type Props = {
  slug: string
}

/**
 * Botón "Reportar perfil" para visitantes anónimos.
 *
 * Abre un diálogo con motivo y comentario opcional, y POSTea a
 * `/api/reportes/[slug]`. No requiere sesión: el visitante se identifica por
 * su IP hasheada en el servidor.
 */
export function BotonReportarPerfil({ slug }: Props): React.ReactElement {
  const [abierto, setAbierto] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<{
    ok: boolean
    mensaje: string
  } | null>(null)

  const motivos = [
    { valor: 'DUDOSO', texto: 'Perfil dudoso' },
    { valor: 'DATO_FALSO', texto: 'Dato falso' },
    { valor: 'CONTENIDO_INADECUADO', texto: 'Contenido inadecuado' },
    { valor: 'ESTAFO', texto: 'Estafa' },
    { valor: 'OTRO', texto: 'Otro motivo' },
  ] as const

  async function enviar(form: HTMLFormElement): Promise<void> {
    setEnviando(true)

    const formData = new FormData(form)
    const motivo = formData.get('motivo') as string
    const detalle = formData.get('detalle') as string

    const respuesta = await fetch(`/api/reportes/${slug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ motivo, detalle }),
    })

    const json = await respuesta.json().catch(() => ({}))

    setResultado({
      ok: respuesta.ok,
      mensaje: json.ok
        ? 'Gracias. Tu reporte fue registrado.'
        : json.error ?? 'No se pudo enviar el reporte.',
    })

    setEnviando(false)
  }

  return (
    <>
      <Button
        variante="secondary"
        onClick={() => setAbierto(true)}
        className="min-h-[44px] px-4 text-sm text-muted"
      >
        Reportar perfil
      </Button>

      {abierto && (
        <dialog
          className="fixed inset-0 z-50 flex items-center justify-center bg-transparent p-4 backdrop:bg-ink/40"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAbierto(false)
          }}
        >
          <Card className="w-full max-w-md p-6">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">Reportar perfil</h2>
            <p className="mt-2 text-sm text-muted">
              Tu reporte es anónimo y ayuda a mantener la plataforma segura. No se revelan tus
              datos al profesional.
            </p>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                enviar(e.currentTarget)
              }}
              className="mt-4 space-y-3"
            >
              <Select name="motivo" label="Motivo" required defaultValue="">
                <option value="" disabled>
                  Elegí un motivo
                </option>
                {motivos.map((m) => (
                  <option key={m.valor} value={m.valor}>
                    {m.texto}
                  </option>
                ))}
              </Select>

              <Textarea name="detalle" label="Comentario (opcional)" rows={3} />

              <div className="flex gap-2 pt-2">
                <Button
                  variante="secondary"
                  onClick={() => {
                    setResultado(null)
                    setAbierto(false)
                  }}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={enviando} cargando={enviando} className="flex-1">
                  Enviar reporte
                </Button>
              </div>
            </form>

            {resultado && (
              <p
                key="resultado"
                className={`mt-4 text-sm font-bold ${resultado.ok ? 'text-green-700' : 'text-ink'}`}
              >
                {resultado.mensaje}
              </p>
            )}
          </Card>
        </dialog>
      )}
    </>
  )
}
