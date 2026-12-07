'use client'

import { useState } from 'react'

import { adminGenerarLoteCodigosPromo } from '@/app/actions/admin/cupones-lanzamiento'

const LOTE = 200

function fechaISOParaInput(fecha: Date): string {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

function hoyMasDiasISO(dias: number): string {
  const fecha = new Date()
  fecha.setDate(fecha.getDate() + dias)
  return fechaISOParaInput(fecha)
}

function enteroPositivo(valor: string): number | null {
  const numero = Number(valor)
  return Number.isInteger(numero) && numero > 0 ? numero : null
}

/**
 * Generador de códigos promocionales del apartado de lanzamiento.
 *
 * Es cliente porque la cantidad no tiene tope: en vez de una sola llamada
 * larga, pide lotes de 200 a la server action y acumula. Así el avance se ve
 * en pantalla y, si un lote falla, quedan los códigos ya creados.
 */
export function GeneradorCodigosPromo(): React.ReactElement {
  const [cantidad, setCantidad] = useState('')
  const [meses, setMeses] = useState('2')
  const [usos, setUsos] = useState('1')
  const [vigenteHasta, setVigenteHasta] = useState(() => hoyMasDiasISO(90))
  const [generando, setGenerando] = useState(false)
  const [objetivo, setObjetivo] = useState<number | null>(null)
  const [codigos, setCodigos] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [copiado, setCopiado] = useState<string | null>(null)

  async function generar(evento: React.FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault()

    if (generando) return

    const cantidadTotal = enteroPositivo(cantidad)
    const mesesGratis = enteroPositivo(meses)
    const usosPorCodigo = enteroPositivo(usos)

    if (cantidadTotal === null) {
      setError('La cantidad debe ser un número entero mayor a 0.')
      return
    }

    if (mesesGratis === null || mesesGratis > 12) {
      setError('Los meses gratis deben estar entre 1 y 12.')
      return
    }

    if (usosPorCodigo === null) {
      setError('Los usos por código deben ser al menos 1.')
      return
    }

    if (!vigenteHasta) {
      setError('Elegí hasta cuándo rigen los códigos.')
      return
    }

    // La fecha elegida corre hasta el final de ese día, no hasta las 00:00.
    const hasta = new Date(`${vigenteHasta}T23:59:59.999`)

    if (Number.isNaN(hasta.getTime()) || hasta.getTime() <= Date.now()) {
      setError('La vigencia debe ser una fecha futura.')
      return
    }

    const hastaISO = hasta.toISOString()
    const acumulados: string[] = []

    setGenerando(true)
    setObjetivo(cantidadTotal)
    setCodigos([])
    setError(null)
    setAviso(null)
    setCopiado(null)

    let errorTexto: string | null = null

    try {
      while (acumulados.length < cantidadTotal) {
        const cantidadLote = Math.min(LOTE, cantidadTotal - acumulados.length)
        const respuesta = await adminGenerarLoteCodigosPromo({
          cantidadTotal,
          cantidadLote,
          creadosPrevios: acumulados.length,
          mesesGratis,
          usosPorCodigo,
          vigenteHasta: hastaISO,
        })

        if (respuesta.codigos.length > 0) {
          acumulados.push(...respuesta.codigos)
          setCodigos([...acumulados])
        }

        if (!respuesta.ok) {
          errorTexto = `${respuesta.error} Se llevaban creados ${acumulados.length} de ${cantidadTotal} códigos.`
          break
        }

        if (respuesta.codigos.length === 0) {
          errorTexto = `No se creó ningún código en este lote. Se llevaban creados ${acumulados.length} de ${cantidadTotal} códigos.`
          break
        }
      }
    } catch {
      errorTexto = `No se pudo terminar la generación. Se llevaban creados ${acumulados.length} de ${cantidadTotal} códigos.`
    } finally {
      setGenerando(false)
    }

    if (errorTexto) {
      setError(errorTexto)
    } else {
      setAviso(`Se crearon ${acumulados.length} códigos promocionales.`)
    }
  }

  async function copiarTexto(texto: string, clave: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(clave)
      setError(null)
      window.setTimeout(() => {
        setCopiado((actual) => (actual === clave ? null : actual))
      }, 2500)
    } catch {
      setError('No se pudo copiar. Tu navegador bloqueó el portapapeles.')
    }
  }

  function descargarTxt(): void {
    if (codigos.length === 0) return

    const blob = new Blob([`${codigos.join('\n')}\n`], {
      type: 'text/plain;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const enlace = document.createElement('a')
    enlace.href = url
    enlace.download = 'codigos-promocionales.txt'
    document.body.appendChild(enlace)
    enlace.click()
    enlace.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <section
      aria-labelledby="generar-codigos-titulo"
      className="tarjeta mt-8 p-5 sm:p-8"
    >
      <h2 id="generar-codigos-titulo" className="text-xl font-black uppercase">
        Generar códigos promocionales
      </h2>
      <p className="mt-2 text-muted">
        Creá códigos de meses gratis para entregar de a uno. La cantidad no
        tiene tope: se generan por lotes de {LOTE} y ves el avance en pantalla.
      </p>

      <form onSubmit={generar} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label htmlFor="codigos-cantidad" className="space-y-2">
          <span className="block text-sm font-black uppercase">Cantidad de códigos</span>
          <input
            id="codigos-cantidad"
            type="number"
            min="1"
            step="1"
            required
            inputMode="numeric"
            value={cantidad}
            disabled={generando}
            onChange={(evento) => setCantidad(evento.target.value)}
            className="campo"
            placeholder="Ej.: 100"
          />
        </label>

        <label htmlFor="codigos-meses" className="space-y-2">
          <span className="block text-sm font-black uppercase">Meses gratis</span>
          <input
            id="codigos-meses"
            type="number"
            min="1"
            max="12"
            step="1"
            required
            inputMode="numeric"
            value={meses}
            disabled={generando}
            onChange={(evento) => setMeses(evento.target.value)}
            className="campo"
          />
        </label>

        <label htmlFor="codigos-usos" className="space-y-2">
          <span className="block text-sm font-black uppercase">Usos por código</span>
          <input
            id="codigos-usos"
            type="number"
            min="1"
            step="1"
            required
            inputMode="numeric"
            value={usos}
            disabled={generando}
            onChange={(evento) => setUsos(evento.target.value)}
            className="campo"
          />
        </label>

        <label htmlFor="codigos-vigencia" className="space-y-2">
          <span className="block text-sm font-black uppercase">Vigente hasta</span>
          <input
            id="codigos-vigencia"
            type="date"
            required
            min={hoyMasDiasISO(0)}
            value={vigenteHasta}
            disabled={generando}
            onChange={(evento) => setVigenteHasta(evento.target.value)}
            className="campo"
          />
        </label>

        <button
          type="submit"
          disabled={generando}
          className="btn-primario justify-self-start disabled:opacity-50 sm:col-span-2 lg:col-span-4"
          aria-busy={generando}
        >
          {generando ? 'Generando…' : 'Generar códigos'}
        </button>
      </form>

      {objetivo !== null ? (
        <div className="mt-6" role="status" aria-live="polite">
          <p className="font-bold">
            Creados {codigos.length} de {objetivo} códigos
          </p>
          <progress
            className="progreso mt-2"
            value={codigos.length}
            max={objetivo}
            aria-label={`Códigos creados: ${codigos.length} de ${objetivo}`}
          />
          <p className="mt-1 text-sm text-muted">
            La generación va por lotes de hasta {LOTE} códigos.
          </p>
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="error mt-6">
          {error}
        </p>
      ) : null}

      {aviso && !error ? (
        <p role="status" className="exito mt-6">
          {aviso}
        </p>
      ) : null}

      {codigos.length > 0 ? (
        <div className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-black uppercase">Códigos generados</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className="btn-secundario min-h-[44px] px-4"
                disabled={generando}
                onClick={() => void copiarTexto(codigos.join('\n'), '__todos__')}
              >
                {copiado === '__todos__' ? 'Copiados' : 'Copiar todos'}
              </button>
              <button
                type="button"
                className="btn-secundario min-h-[44px] px-4"
                disabled={generando}
                onClick={descargarTxt}
              >
                Descargar .txt
              </button>
            </div>
          </div>

          <ul
            aria-label="Códigos promocionales generados"
            className="mt-4 max-h-80 divide-y divide-ink/20 overflow-y-auto border-y-[3px] border-ink"
          >
            {codigos.map((codigo) => (
              <li
                key={codigo}
                className="flex items-center justify-between gap-3 px-3 py-2"
              >
                <span className="break-all font-mono text-sm font-bold">{codigo}</span>
                <button
                  type="button"
                  className="btn-secundario min-h-[44px] shrink-0 px-3 text-sm"
                  onClick={() => void copiarTexto(codigo, codigo)}
                >
                  {copiado === codigo ? 'Copiado' : 'Copiar'}
                </button>
              </li>
            ))}
          </ul>

          <p className="mt-2 text-sm text-muted">
            Entregá un código por persona. La lista de cupones de abajo se
            actualiza al recargar la página.
          </p>
        </div>
      ) : null}
    </section>
  )
}
