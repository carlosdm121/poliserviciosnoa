import { readFileSync } from 'node:fs'

import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

import { FormularioPerfil } from '@/components/perfil/FormularioPerfil'
import type { CiudadCatalogo, GrupoCatalogo } from '@/services/catalogo'
import type { EditarPerfil } from '@/services/perfil'

vi.mock('next/link', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) =>
    createElement('a', { href, className }, children),
}))
vi.mock('next-auth/react', () => ({ signIn: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }),
}))
vi.mock('@/app/actions/registro', () => ({
  registrarProfesional: vi.fn(),
  registrarProfesionalConGoogle: vi.fn(),
}))
vi.mock('@/app/actions/perfil', () => ({ guardarDatosPerfil: vi.fn() }))

const GRUPOS: GrupoCatalogo[] = [
  {
    id: 'g1',
    nombre: 'Oficios',
    icono: '🛠️',
    rubros: [
      {
        id: 'r1',
        nombre: 'Electricista',
        requiereMatricula: true,
        etiquetaMatricula: 'Matrícula',
        subcategorias: [],
      },
    ],
  },
]

const CIUDADES: CiudadCatalogo[] = [{ id: 'c1', nombre: 'San Miguel de Tucumán', provincia: 'Tucumán' }]

const DATOS: EditarPerfil = {
  id: 'p1',
  type: 'PERSON',
  name: 'Carlos Ramírez',
  avatarUrl: null,
  description: 'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.',
  company: {
    companyName: '',
    tradeName: '',
    cuit: '',
    teamSize: null,
    yearFounded: null,
    website: '',
  },
  facebookUrl: '',
  instagramUrl: '',
  province: 'TUCUMAN',
  baseCityId: 'c1',
  coversWholeProvince: false,
  otherProvinces: [],
  cityIds: [],
  primaryCategoryId: 'r1',
  secondaryCategoryId: '',
  subcategoryIds: [],
  licenseNumber: '',
}

function render(props: Partial<Parameters<typeof FormularioPerfil>[0]> = {}): string {
  return renderToStaticMarkup(
    createElement(FormularioPerfil, {
      modo: 'edicion-admin',
      datos: DATOS,
      grupos: GRUPOS,
      ciudades: CIUDADES,
      guardarPerfilAdmin: vi.fn(),
      ...props,
    }),
  )
}

describe('FormularioPerfil en modo edicion-admin', () => {
  it('muestra Guardar cambios y precarga los datos sin sección de cuenta', () => {
    const html = render()

    expect(html).toContain('Guardar cambios')
    expect(html).not.toContain('Guardar perfil')
    expect(html).not.toContain('Tu cuenta')
    expect(html).not.toContain('name="email"')
    expect(html).not.toContain('name="password"')
    expect(html).not.toContain('name="whatsapp"')
    expect(html).not.toContain('name="aceptaTerminos"')
    expect(html).toContain('value="Carlos Ramírez"')
    expect(html).toContain('Paso 1')
  })

  it('el modo edicion normal conserva Guardar perfil', () => {
    const html = render({ modo: 'edicion', guardarPerfilAdmin: undefined })

    expect(html).toContain('Guardar perfil')
    expect(html).not.toContain('Guardar cambios')
  })

  it('el modo admin de alta conserva Crear espacio', () => {
    const html = render({ modo: 'admin', datos: undefined })

    expect(html).toContain('Crear espacio')
    expect(html).toContain('Tu cuenta')
  })

  it('enviar valida la disponibilidad antes de revisar la descripción', () => {
    const fuente = readFileSync(
      new URL('../src/components/perfil/FormularioPerfil.tsx', import.meta.url),
      'utf8',
    )
    const guard = fuente.indexOf('La edición desde el panel no está disponible. Recargá la página.')
    const revision = fuente.indexOf('const revision = revisarDescripcion(descripcion)')

    expect(guard).toBeGreaterThan(-1)
    expect(revision).toBeGreaterThan(-1)
    expect(guard).toBeLessThan(revision)
  })

  it('captura id y acción, vuelve a verificarlos y llama guardarAdmin(idPerfil, payload)', () => {
    const fuente = readFileSync(
      new URL('../src/components/perfil/FormularioPerfil.tsx', import.meta.url),
      'utf8',
    )

    expect(fuente).toContain('const idPerfil = datos?.id')
    expect(fuente).toContain('const guardarAdmin = guardarPerfilAdmin')
    expect(fuente).toContain('guardarAdmin(idPerfil, payload)')
    expect(fuente).toContain('const payload: PerfilInput')
    expect(fuente).toContain("'Guardamos los cambios.'")
    expect(fuente).toContain("'edicion-admin'")
    expect(fuente).toContain('guardarPerfilAdmin?:')
    expect(fuente).toContain("import type { EspacioCreadoAdmin } from '@/app/actions/admin/crear-perfil'")
    expect(fuente).not.toContain('adminGuardarPerfil')
    expect(fuente).not.toContain('editar-perfil')
  })
})
