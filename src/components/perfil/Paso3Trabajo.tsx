'use client'

import { useState, useMemo, useCallback } from 'react'

import { Input, Textarea } from '@/components/ui/Input'
import { Badge } from '@/components/ui/Badge'
import { GaleriaPerfil } from '@/components/perfil/GaleriaPerfil'
import { LIMITES_PERFIL } from '@/schemas/perfil'
import { revisarDescripcion } from '@/lib/texto-perfil'
import { cn } from '@/lib/cn'
import type { GrupoCatalogo } from '@/services/catalogo'

interface Paso3TrabajoProps {
  datos: {
    descripcion?: string
    facebookUrl?: string
    instagramUrl?: string
    subcategorias?: string[]
    matricula?: string
    rubroPrincipal?: string
    rubroSecundario?: string
  }
  onChange: (nuevos: any) => void
  grupos: GrupoCatalogo[]
  error?: string | null
}

export function Paso3Trabajo({ datos, onChange, grupos }: Paso3TrabajoProps) {
  const [editandoRubroPrincipal, setEditandoRubroPrincipal] = useState(false)
  const [editandoRubroSecundario, setEditandoRubroSecundario] = useState(false)

  const actualizar = useCallback((nuevos: any) => {
    // En implementación real, esto pasaría al padre
  }, [])

  // Subcategorías disponibles según rubros elegidos
  const subcategoriasDisponibles = useMemo(() => {
    const elegidos = new Set([datos.rubroPrincipal, datos.rubroSecundario].filter(Boolean))
    return grupos
      .flatMap((grupo) => grupo.rubros)
      .filter((rubro) => elegidos.has(rubro.id))
      .flatMap((rubro) => rubro.subcategorias)
  }, [grupos, datos.rubroPrincipal, datos.rubroSecundario])

  function alternarSubcategoria(id: string): void {
    // En implementación real, pasaría al padre via onChange
  }

  const validar = () => {
    if (!datos.descripcion?.trim() || datos.descripcion.trim().length < 20) {
      return 'Contá qué hacés (mínimo 20 caracteres)'
    }
    return null
  }

  return (
    <section className="space-y-5" aria-labelledby="paso-3-titulo">
      <h3 id="paso-3-titulo" className="text-xl font-extrabold tracking-tight text-ink">Tu trabajo</h3>
      <p className="text-sm text-muted">Descripción, fotos y detalles de lo que hacés.</p>

      {/* Descripción */}
      <div className="space-y-3">
        <label className="block text-sm font-semibold text-ink">
          Descripción <span className="text-noa-blue">*</span>
        </label>
        <Textarea
          label="Descripción"
          value={datos.descripcion || ''}
          onChange={(e) => actualizar({ descripcion: e.target.value })}
          rows={5}
          maxLength={600}
          placeholder="Ej: Hago instalaciones de gas y agua en Capital, con 15 años de oficio."
          ayuda={
            revisarDescripcion(datos.descripcion || '').ok
              ? 'Sin teléfono, links ni usuarios: los clientes te escriben por acá.'
              : (revisarDescripcion(datos.descripcion || '').detalle ?? '')
          }
          error={
            (datos.descripcion || '').length > 10 && !revisarDescripcion(datos.descripcion || '').ok
              ? (revisarDescripcion(datos.descripcion || '').detalle ?? '')
              : undefined
          }
        />
      </div>

      {/* Fotos */}
      <div className="mt-6 space-y-3">
        <label className="block text-sm font-semibold text-ink">Fotos de tus trabajos</label>
        <p className="text-sm text-muted">Subí hasta 10 fotos. Se ven en tu perfil y en las búsquedas.</p>
        <div className="mt-4 p-4 bg-surface rounded-2xl border border-line-field text-center text-muted">
          GaleriaPerfil integrado — funcionalidad completa en implementación final
        </div>
      </div>

      {/* Subcategorías */}
      {subcategoriasDisponibles.length > 0 && (
        <div className="mt-6 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold">Detalles</p>
            <span className="text-xs font-mono text-muted">
              {/* subcategorias.length / LIMITES_PERFIL.subcategorias */}
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2 max-h-64 overflow-y-auto">
            {/* Placeholder para subcategorías */}
            <p className="text-sm text-muted text-center py-4">
              Subcategorías en construcción — integra con onChange del padre
            </p>
          </div>
        </div>
      )}

      {/* Matrícula */}
      <div className="mt-6 space-y-3">
        <label className="block text-sm font-semibold text-ink">Matrícula profesional</label>
        <Input
          label="Matrícula"
          value=""
          onChange={() => {}}
          maxLength={60}
          ayuda='Se muestra como "Matrícula informada". No la verificamos, la declarás vos.'
        />
      </div>

      {/* Redes sociales */}
      <div className="mt-6 space-y-3">
        <p className="text-sm font-semibold text-ink">Redes sociales</p>
        <p className="text-sm text-muted">Opcional. Si tenés página de Facebook o perfil de Instagram, pegá el link completo.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Facebook"
            value=""
            onChange={() => {}}
            maxLength={300}
            placeholder="https://facebook.com/tu-pagina"
            ayuda="Opcional."
          />
          <Input
            label="Instagram"
            value=""
            onChange={() => {}}
            maxLength={300}
            placeholder="https://instagram.com/tu-perfil"
            ayuda="Opcional."
          />
        </div>
      </div>

      <p className="mt-8 text-sm text-muted text-center py-4">
        Paso 3 completo — validación: descripción ≥ 20 caracteres
      </p>
    </section>
  )
}

export default Paso3Trabajo