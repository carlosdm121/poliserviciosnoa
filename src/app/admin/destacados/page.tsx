import Link from 'next/link'

import {
  adminDestacarDelMesForm,
  adminQuitarDestacadoDelMesForm,
} from '@/app/actions/admin'
import { Aviso } from '@/components/admin/Aviso'
import { Paginacion } from '@/components/admin/Paginacion'
import { exigirAccesoPagina } from '@/lib/admin-auth'
import { PROVINCIAS } from '@/lib/constantes'
import { formatearFechaLarga, ultimoDiaDelMesArgentina } from '@/lib/fechas'
import {
  listarDestacadosVigentesAdmin,
  listarPerfilesParaDestacar,
} from '@/services/admin'

export const metadata = { title: 'Destacados', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

function uno(valor: string | string[] | undefined): string {
  return typeof valor === 'string' ? valor : ''
}

function fechaVencimiento(fecha: Date): string {
  return new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'America/Argentina/Buenos_Aires',
  }).format(fecha)
}

/**
 * Destacados del mes.
 *
 * Solo el admin elige qué perfiles se destacan. Cada elegido queda con
 * `destacadoHasta` en el primer instante del mes siguiente (hora argentina),
 * así se muestra durante todo el mes y expira solo sin tareas programadas.
 */
export default async function PaginaDestacados({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  await exigirAccesoPagina('destacados')
  const sp = await searchParams

  const q = uno(sp.q)
  const paginaPedida = uno(sp.pagina)

  const [{ filas, pagina }, vigentes] = await Promise.all([
    listarPerfilesParaDestacar({ q, pagina: Number(paginaPedida) || 1 }),
    listarDestacadosVigentesAdmin(),
  ])

  const ahora = new Date()
  const ultimoDia = ultimoDiaDelMesArgentina(ahora)

  const parametros = new URLSearchParams()
  if (q) parametros.set('q', q)
  if (paginaPedida) parametros.set('pagina', paginaPedida)
  const query = parametros.toString()
  const ruta = query ? `/admin/destacados?${query}` : '/admin/destacados'

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-black uppercase tracking-tight">Destacados del mes</h1>
      <p className="mt-2 text-muted">
        Solo administración elige los perfiles destacados. Se muestran en la home y en la
        búsqueda hasta el {formatearFechaLarga(ultimoDia)} a las 23:59 (hora argentina) y
        después se quitan solos.
      </p>

      <div className="mt-4 space-y-3">
        <Aviso ok={uno(sp.ok)} error={uno(sp.error)} />
      </div>

      <section className="mt-6 border-[3px] border-ink p-4">
        <h2 className="font-black uppercase">Destacados vigentes ({vigentes.length})</h2>
        {vigentes.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Todavía no hay perfiles destacados este mes.</p>
        ) : (
          <ul className="mt-3 divide-y divide-ink/20">
            {vigentes.map((perfil) => (
              <li
                key={perfil.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <Link
                    className="font-bold underline underline-offset-2"
                    href={`/admin/perfiles/${perfil.id}`}
                  >
                    {perfil.name}
                  </Link>
                  {perfil.tradeName || perfil.companyName ? (
                    <span className="block text-sm text-muted">
                      {perfil.tradeName ?? perfil.companyName}
                    </span>
                  ) : null}
                  {perfil.destacadoHasta ? (
                    <span className="block text-xs text-muted">
                      Vence {fechaVencimiento(perfil.destacadoHasta)}
                    </span>
                  ) : null}
                </div>
                <form action={adminQuitarDestacadoDelMesForm}>
                  <input type="hidden" name="profileId" value={perfil.id} />
                  <input type="hidden" name="ruta" value={ruta} />
                  <button className="btn-secundario px-3 py-1 text-sm" type="submit">
                    Quitar
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <form
        method="get"
        className="mt-6 flex flex-wrap items-end gap-3 border-[3px] border-ink p-4"
      >
        <label className="min-w-[220px] flex-1">
          <span className="mb-1 block text-sm font-bold uppercase">Buscar</span>
          <input
            name="q"
            defaultValue={q}
            className="campo"
            placeholder="Nombre, empresa o nombre de fantasía"
          />
        </label>
        <button className="btn-primario" type="submit">
          Buscar
        </button>
        <Link className="btn-secundario" href="/admin/destacados">
          Limpiar
        </Link>
      </form>

      <div className="mt-6 overflow-x-auto">
        <table className="w-full min-w-[800px] border-collapse text-sm">
          <thead>
            <tr className="border-b-[3px] border-ink text-left uppercase">
              <th className="p-2">Perfil</th>
              <th className="p-2">Ubicación</th>
              <th className="p-2">Rubro</th>
              <th className="p-2">Destacado</th>
              <th className="p-2">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filas.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-6 text-center text-muted">
                  No hay perfiles publicados y aprobados con esa búsqueda.
                </td>
              </tr>
            ) : (
              filas.map((fila) => {
                const hasta = fila.destacadoHasta
                const esVigente = hasta !== null && hasta > ahora

                return (
                  <tr key={fila.id} className="border-b border-ink/30 align-top">
                    <td className="p-2">
                      <Link
                        className="font-bold underline underline-offset-2"
                        href={`/admin/perfiles/${fila.id}`}
                      >
                        {fila.name}
                      </Link>
                      {fila.companyName ? (
                        <span className="block text-muted">{fila.companyName}</span>
                      ) : null}
                      {fila.tradeName ? (
                        <span className="block text-muted">{fila.tradeName}</span>
                      ) : null}
                    </td>
                    <td className="p-2">
                      {fila.ciudad ?? '-'}
                      <span className="block text-muted">
                        {fila.provincia ? PROVINCIAS[fila.provincia].nombre : '-'}
                      </span>
                    </td>
                    <td className="p-2">{fila.rubro ?? '-'}</td>
                    <td className="p-2">
                      {esVigente && hasta ? (
                        <>
                          <span className="etiqueta">Ya destacado</span>
                          <span className="mt-1 block text-muted">
                            Vence {fechaVencimiento(hasta)}
                          </span>
                        </>
                      ) : hasta ? (
                        <span className="text-muted">Venció {fechaVencimiento(hasta)}</span>
                      ) : (
                        <span className="text-muted">No destacado</span>
                      )}
                    </td>
                    <td className="p-2">
                      {esVigente ? (
                        <form action={adminQuitarDestacadoDelMesForm}>
                          <input type="hidden" name="profileId" value={fila.id} />
                          <input type="hidden" name="ruta" value={ruta} />
                          <button className="btn-secundario px-3 py-1 text-sm" type="submit">
                            Quitar
                          </button>
                        </form>
                      ) : (
                        <form action={adminDestacarDelMesForm}>
                          <input type="hidden" name="profileId" value={fila.id} />
                          <input type="hidden" name="ruta" value={ruta} />
                          <button className="btn-primario px-3 py-1 text-sm" type="submit">
                            Destacar este mes
                          </button>
                        </form>
                      )}
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4">
        <Paginacion pagina={pagina} base="/admin/destacados" params={{ q }} />
      </div>
    </div>
  )
}
