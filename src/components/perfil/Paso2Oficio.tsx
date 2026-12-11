'use client'

import { useState, useMemo, useCallback } from 'react'

import { Input, Select } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { SelectorRubro } from '@/components/catalogo/SelectorRubro'
import { ChipProvincia } from '@/components/ui/ChipProvincia'
import { PROVINCIAS, PROVINCIAS_LISTA } from '@/lib/constantes'
import { cn } from '@/lib/cn'
import type { GrupoCatalogo, CiudadCatalogo } from '@/services/catalogo'

interface Paso2OficioProps {
  datos: {
    rubroPrincipal?: string
    rubroSecundario?: string
    provincia?: string
    ciudad?: string
    cobertura?: string[]
    todaProvincia?: boolean
    otrasProvincias?: string[]
  }
  onChange: (nuevos: any) => void
  grupos: GrupoCatalogo[]
  ciudades: CiudadCatalogo[]
}

export function Paso2Oficio({ datos, onChange, grupos, ciudades }: Paso2OficioProps) {
  const [editandoRubroPrincipal, setEditandoRubroPrincipal] = useState(false)
  const [editandoRubroSecundario, setEditandoRubroSecundario] = useState(false)

  const actualizar = useCallback((nuevos: any) => {
    onChange(nuevos)
  }, [onChange])

  // Subcategorías disponibles según rubros elegidos
  const subcategoriasDisponibles = useMemo(() => {
    const elegidos = new Set([datos.rubroPrincipal, datos.rubroSecundario].filter(Boolean))
    return grupos
      .flatMap((grupo) => grupo.rubros)
      .filter((rubro) => elegidos.has(rubro.id))
      .flatMap((rubro) => rubro.subcategorias)
  }, [grupos, datos.rubroPrincipal, datos.rubroSecundario])

  // Rubros elegidos con su grupo
  const rubrosConGrupo = useMemo(
    () =>
      grupos.flatMap((grupo) =>
        grupo.rubros.map((rubro) => ({ grupo: grupo.nombre, rubro })),
      ),
    [grupos],
  )

  const rubroPrincipalSeleccionado = rubrosConGrupo.find(
    ({ rubro }) => rubro.id === datos.rubroPrincipal,
  )
  const rubroSecundarioSeleccionado = rubrosConGrupo.find(
    ({ rubro }) => rubro.id === datos.rubroSecundario,
  )

  function filtrarSubcategoriasSegunRubros(ids: string[]): void {
    const elegidos = new Set(ids.filter(Boolean))
    const validas = new Set(
      grupos
        .flatMap((grupo) => grupo.rubros)
        .filter((rubro) => elegidos.has(rubro.id))
        .flatMap((rubro) => rubro.subcategorias)
        .map((sub) => sub.id),
    )
    // Nota: en implementación real, esto debería actualizar via onChange
  }

  function elegirRubroPrincipal(id: string): void {
    onChange({ rubroPrincipal: id })
    const secundarioVigente = id === datos.rubroSecundario ? '' : (datos.rubroSecundario ?? '')
    if (!secundarioVigente) onChange({ rubroSecundario: '' })
    filtrarSubcategoriasSegunRubros([id, secundarioVigente].filter(Boolean) as string[])
    setEditandoRubroPrincipal(false)
  }

  function elegirRubroSecundario(id: string): void {
    onChange({ rubroSecundario: id })
    filtrarSubcategoriasSegunRubros([(datos.rubroPrincipal ?? ''), id].filter(Boolean) as string[])
    setEditandoRubroSecundario(false)
  }

  function quitarRubroSecundario(): void {
    onChange({ rubroSecundario: '' })
    filtrarSubcategoriasSegunRubros([(datos.rubroPrincipal ?? '')].filter(Boolean) as string[])
    setEditandoRubroSecundario(false)
  }

  const ciudadesDeProvincia = useMemo(
    () => ciudades.filter((c) => c.provincia === datos.provincia),
    [ciudades, datos.provincia],
  )

  function cambiarProvincia(nueva: string): void {
    onChange({ provincia: nueva, ciudad: '', cobertura: [] })
  }

  function alternarCobertura(id: string): void {
    onChange((prev: any) => {
      const previas = prev.cobertura || []
      if (previas.includes(id)) return { ...prev, cobertura: previas.filter((c: string) => c !== id) }
      if (previas.length >= 8) return prev // Límite hardcodeado por ahora
      return { ...prev, cobertura: [...previas, id] }
    })
  }

  const validar = () => {
    if (!datos.rubroPrincipal) return 'Elegí tu rubro principal'
    if (!datos.provincia) return 'Elegí tu provincia'
    if (!datos.ciudad) return 'Elegí tu ciudad'
    return null
  }

  return (
    <section className="space-y-5" aria-labelledby="paso-2-titulo">
      <h3 id="paso-2-titulo" className="text-xl font-extrabold tracking-tight text-ink">Tu oficio</h3>
      <p className="text-sm text-muted">Dónde trabajás y qué hacés.</p>

      {/* Rubro principal */}
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-ink">Rubro principal <span className="text-noa-blue">*</span></label>
        {rubroPrincipalSeleccionado && !editandoRubroPrincipal ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line-field bg-surface/60 p-4">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-widest text-muted">Rubro principal *</p>
              <p className="mt-1 text-lg font-extrabold leading-tight text-ink">{rubroPrincipalSeleccionado.rubro.nombre}</p>
              <p className="mt-0.5 text-sm text-muted">{rubroPrincipalSeleccionado.grupo}</p>
            </div>
            <Button variante="secondary" onClick={() => setEditandoRubroPrincipal(true)} className="shrink-0 px-4">
              Cambiar
            </Button>
          </div>
        ) : editandoRubroPrincipal ? (
          <div>
            <SelectorRubro
              etiqueta="Rubro principal"
              grupos={grupos}
              valor={datos.rubroPrincipal ?? ''}
              onChange={elegirRubroPrincipal}
              requerido
            />
            <div className="mt-3">
              <Button variante="ghost" onClick={() => setEditandoRubroPrincipal(false)} className="px-4">
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-dashed border-line-field p-4">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-widest text-muted">Rubro principal *</p>
              <p className="mt-1 font-extrabold text-ink">Todavía sin elegir</p>
              <p className="mt-0.5 text-sm text-muted">Es el que se muestra primero en las búsquedas.</p>
            </div>
            <Button variante="secondary" onClick={() => setEditandoRubroPrincipal(true)} className="shrink-0 px-4">
              Elegir
            </Button>
          </div>
        )}
      </div>

      {/* Rubro secundario */}
      <div className="space-y-3 mt-6">
        <label className="block text-sm font-semibold text-ink">Rubro secundario</label>
        {rubroSecundarioSeleccionado && !editandoRubroSecundario ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-line-field bg-surface/60 p-4">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-widest text-muted">Rubro secundario</p>
              <p className="mt-1 text-lg font-extrabold leading-tight text-ink">{rubroSecundarioSeleccionado.rubro.nombre}</p>
              <p className="mt-0.5 text-sm text-muted">{rubroSecundarioSeleccionado.grupo}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variante="secondary" onClick={() => setEditandoRubroSecundario(true)} className="px-4">
                Cambiar
              </Button>
              <Button variante="ghost" onClick={quitarRubroSecundario} className="px-4">
                Quitar
              </Button>
            </div>
          </div>
        ) : (datos.rubroSecundario || editandoRubroSecundario) ? (
          <div>
            <SelectorRubro
              etiqueta="Rubro secundario"
              grupos={grupos}
              valor={datos.rubroSecundario ?? ''}
              onChange={elegirRubroSecundario}
              excluir={datos.rubroPrincipal}
              ayuda="Opcional. El que más te conviene elegir es el que se busca más."
            />
            <div className="mt-3">
              <Button variante="ghost" onClick={() => setEditandoRubroSecundario(false)} className="px-4">
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-dashed border-line-field p-4">
            <div className="min-w-0">
              <p className="text-xs font-black uppercase tracking-widest text-muted">Rubro secundario</p>
              <p className="mt-1 font-extrabold text-ink">Opcional</p>
              <p className="mt-0.5 text-sm text-muted">El que más te conviene elegir es el que se busca más.</p>
            </div>
            <Button variante="secondary" onClick={() => setEditandoRubroSecundario(true)} className="shrink-0 px-4">
              Elegir
            </Button>
          </div>
        )}
      </div>

      {/* Subcategorías */}
      {subcategoriasDisponibles.length > 0 && (
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Detalles</p>
            <span className="text-xs font-mono text-muted">
              {/* subcategorias.length se pasaría por props */}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 max-h-64 overflow-y-auto">
            {/* Subcategorías checkboxes - placeholder */}
            <p className="text-sm text-muted text-center py-4">Subcategorías en construcción…</p>
          </div>
        </div>
      )}

      {/* Provincia y ciudad */}
      <div className="mt-6 space-y-3">
        <label className="block text-sm font-semibold text-ink">Provincia <span className="text-noa-blue">*</span></label>
        <Select
          label="Provincia"
          value={datos.provincia || ''}
          onChange={(e) => onChange({ provincia: e.target.value, ciudad: '', cobertura: [] })}
          disabled={!datos.rubroPrincipal}
        >
          <option value="">Elegí una provincia</option>
          {PROVINCIAS_LISTA.map((p) => (
            <option key={p} value={PROVINCIAS[p].slug}>{PROVINCIAS[p].nombre}</option>
          ))}
        </Select>
      </div>

      {datos.provincia && (
        <>
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-ink">Ciudad base <span className="text-noa-blue">*</span></label>
            <Select
              label="Ciudad base"
              value={datos.ciudad || ''}
              onChange={(e) => onChange({ ciudad: e.target.value })}
              disabled={!datos.provincia}
            >
              <option value="">Elegí una ciudad</option>
              {ciudades.filter((c) => c.provincia === datos.provincia).map((c) => (
                <option key={c.id} value={c.id}>{c.nombre}</option>
              ))}
            </Select>
          </div>

          <div className="space-y-3">
            <label className="flex cursor-pointer items-center gap-3 font-bold">
              <input
                type="checkbox"
                checked={false}
                onChange={() => {}}
              />
              Atiendo toda la provincia
            </label>

            <p className="text-sm font-bold">Otras ciudades donde podés trabajar</p>
            <p className="text-sm text-muted">La ciudad base ya está cubierta.</p>

            <div className="max-h-64 overflow-y-auto rounded-2xl border-[1.5px] border-line-field p-4 sm:grid-cols-2 grid gap-2">
              <p className="text-sm text-muted text-center py-4">Ciudades en construcción…</p>
            </div>
          </div>
        </>
      )}

      {/* Otras provincias */}
      <div className="mt-6 space-y-3">
        <p className="text-sm font-bold">También atendés en otras provincias</p>
        <div className="flex flex-wrap gap-3">
          {/* Placeholder */}
          <p className="text-sm text-muted text-center py-4 w-full">Otras provincias en construcción…</p>
        </div>
      </div>

      <p className="mt-6 text-sm text-muted text-center py-8">
        Paso 2 completo — verificación de validación en construcción
      </p>
    </section>
  )
}

export default Paso2Oficio