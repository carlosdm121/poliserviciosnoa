import { format } from 'node:util'

import { createElement, type ReactElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  exigirAccesoPagina: vi.fn(),
  perfilDetalleAdmin: vi.fn(),
  obtenerPerfilParaEditarPorId: vi.fn(),
  obtenerCatalogoPerfil: vi.fn(),
  listarImagenes: vi.fn(),
  adminGuardarPerfil: vi.fn(),
  formulario: vi.fn(),
  subidor: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`)
  },
  notFound: () => {
    throw new Error('NOT_FOUND')
  },
}))
vi.mock('next/link', () => ({
  default: ({ href, className, children }: { href: string; className?: string; children: ReactNode }) =>
    createElement('a', { href, className }, children),
}))
vi.mock('@/lib/admin-auth', () => ({ exigirAccesoPagina: mocks.exigirAccesoPagina }))
vi.mock('@/app/actions/admin', () => ({
  adminAccionPerfil: vi.fn(),
  adminAnularVoto: vi.fn(),
  adminDestacarPerfilForm: vi.fn(),
  adminEditarWhatsapp: vi.fn(),
  adminOcultarImagen: vi.fn(),
  adminRevisarMatricula: vi.fn(),
  adminResolverEmpresa: vi.fn(),
  adminResolverRiesgoForm: vi.fn(),
  adminVerificarWhatsapp: vi.fn(),
}))
vi.mock('@/app/actions/admin/editar-perfil', () => ({
  adminGuardarPerfil: mocks.adminGuardarPerfil,
}))
vi.mock('@/services/admin', () => ({ perfilDetalleAdmin: mocks.perfilDetalleAdmin }))
vi.mock('@/services/perfil', () => ({
  obtenerPerfilParaEditarPorId: mocks.obtenerPerfilParaEditarPorId,
}))
vi.mock('@/services/catalogo', () => ({
  obtenerCatalogoPerfil: mocks.obtenerCatalogoPerfil,
}))
vi.mock('@/services/galeria', () => ({ listarImagenes: mocks.listarImagenes }))
vi.mock('@/components/perfil/FormularioPerfil', () => ({
  FormularioPerfil: (props: Record<string, unknown>) => {
    mocks.formulario(props)
    return null
  },
}))
vi.mock('@/components/admin/SubidorFotosAdmin', () => ({
  SubidorFotosAdmin: (props: Record<string, unknown>) => {
    mocks.subidor(props)
    return null
  },
}))

import PaginaPerfil from '@/app/admin/perfiles/[id]/page'
import PaginaEditar, {
  dynamic as dynamicEditar,
  metadata as metadataEditar,
} from '@/app/admin/perfiles/[id]/editar/page'
import type { EditarPerfil } from '@/services/perfil'
import type { ImagenGaleria } from '@/schemas/galeria'

const ADMIN = { id: 'admin-1', email: 'admin@test.com', role: 'ADMIN' as const }
const MODERADOR = { id: 'mod-1', email: 'mod@test.com', role: 'MODERADOR' as const }

const PERFIL_DETALLE = {
  id: 'p1',
  name: 'Carlos Ramírez',
  slug: 'carlos-ramirez-electricista',
  type: 'PERSON' as const,
  companyName: null,
  tradeName: null,
  cuit: null,
  website: null,
  description: 'Electricista con quince años de oficio en Tucumán. Hago instalaciones y tableros.',
  shortBio: null,
  whatsappE164: '+5493811234567',
  whatsappVerifiedAt: new Date('2026-01-01T10:00:00Z'),
  whatsappVerifiedBy: null,
  moderationStatus: 'APROBADO',
  moderationReason: null,
  moderationReviewedAt: null,
  moderationReviewedBy: null,
  unpublishedReason: null,
  isPublished: true,
  licenseNumber: null,
  licenseReviewedAt: null,
  licenseReviewedBy: null,
  companyDocumentKey: null,
  companyDocumentReviewedAt: null,
  companyVerifiedAt: null,
  companyVerifiedBy: null,
  companyRejectionReason: null,
  bannerImageId: 'img-1',
  cardImageId: null,
  createdAt: new Date('2026-01-01T10:00:00Z'),
  destacadoHasta: null,
  user: {
    id: 'u1',
    email: 'carlos@test.com',
    emailVerified: new Date('2026-01-02T10:00:00Z') as Date | null,
    createdAt: new Date('2026-01-01T10:00:00Z'),
  },
  baseCity: { name: 'San Miguel de Tucumán', province: 'Tucumán' },
  coverage: [],
  categories: [],
  subscription: null,
  images: [],
  votes: [],
  riskSignals: [],
  reports: [],
  reclamos: [],
}

const EDITABLE: EditarPerfil = {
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

const CATALOGO = { grupos: [], ciudades: [], rubrosLicenciados: {} }

const IMAGENES: ImagenGaleria[] = [
  {
    id: 'img-1',
    publicId: 'perfiles/p1/foto-1',
    url: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/foto-1.jpg',
    width: 800,
    height: 600,
    sortOrder: 0,
    isHidden: false,
  },
]

function params(id = 'p1'): { params: Promise<{ id: string }> } {
  return { params: Promise.resolve({ id }) }
}

function renderFicha(elemento: ReactElement): string {
  const avisos: string[] = []
  const spy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    avisos.push(format(...args))
  })

  let html: string
  try {
    html = renderToStaticMarkup(elemento)
  } finally {
    spy.mockRestore()
  }

  for (const aviso of avisos) {
    expect(aviso).toContain('Warning: Invalid value for prop `action` on <form> tag.')
  }

  return html
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.exigirAccesoPagina.mockResolvedValue(ADMIN)
  mocks.perfilDetalleAdmin.mockResolvedValue(PERFIL_DETALLE)
  mocks.obtenerPerfilParaEditarPorId.mockResolvedValue(EDITABLE)
  mocks.obtenerCatalogoPerfil.mockResolvedValue(CATALOGO)
  mocks.listarImagenes.mockResolvedValue(IMAGENES)
})

describe('página de edición desde el panel', () => {
  it('el admin carga los datos, el aviso y las fotos', async () => {
    mocks.perfilDetalleAdmin.mockResolvedValue({
      ...PERFIL_DETALLE,
      user: { ...PERFIL_DETALLE.user, emailVerified: null },
    })

    const html = renderToStaticMarkup(await PaginaEditar(params()))

    expect(html).toContain('Editar perfil')
    expect(html).toContain('Carlos Ramírez')
    expect(html).toContain('Volver a la ficha')
    expect(html).toContain('href="/admin/perfiles/p1"')
    expect(html).toContain(
      'La dirección pública no cambia al renombrar el perfil: sigue siendo /carlos-ramirez-electricista.',
    )
    expect(html).not.toContain('El email no está verificado.')
    expect(html).not.toContain('Verificar el email a mano')
    expect(html).not.toContain('#verificar-email')
    expect(html).toContain('Fotos')

    expect(mocks.obtenerPerfilParaEditarPorId).toHaveBeenCalledWith('p1')
    expect(mocks.obtenerCatalogoPerfil).toHaveBeenCalledTimes(1)
    expect(mocks.listarImagenes).toHaveBeenCalledWith('p1')

    expect(mocks.formulario).toHaveBeenCalled()
    expect(mocks.formulario.mock.calls[0]![0]).toEqual(
      expect.objectContaining({
        modo: 'edicion-admin',
        datos: EDITABLE,
        grupos: CATALOGO.grupos,
        ciudades: CATALOGO.ciudades,
        guardarPerfilAdmin: mocks.adminGuardarPerfil,
      }),
    )
    expect(mocks.subidor).toHaveBeenCalled()
    expect(mocks.subidor.mock.calls[0]![0]).toEqual(
      expect.objectContaining({
        profileId: 'p1',
        imagenesIniciales: IMAGENES,
        publicadoInicial: true,
        bannerImageId: 'img-1',
        cardImageId: null,
      }),
    )
  })

  it('con email verificado no muestra el aviso', async () => {
    const html = renderToStaticMarkup(await PaginaEditar(params()))

    expect(html).not.toContain('El email no está verificado.')
    expect(html).not.toContain('Verificar el email a mano')
  })

  it('un moderador es redirigido a la ficha sin cargar servicios', async () => {
    mocks.exigirAccesoPagina.mockResolvedValue(MODERADOR)

    await expect(PaginaEditar(params())).rejects.toThrow('REDIRECT:/admin/perfiles/p1')

    expect(mocks.perfilDetalleAdmin).not.toHaveBeenCalled()
    expect(mocks.obtenerPerfilParaEditarPorId).not.toHaveBeenCalled()
    expect(mocks.obtenerCatalogoPerfil).not.toHaveBeenCalled()
    expect(mocks.listarImagenes).not.toHaveBeenCalled()
  })

  it('devuelve 404 si falta la ficha o los datos editables', async () => {
    mocks.perfilDetalleAdmin.mockResolvedValueOnce(null)
    await expect(PaginaEditar(params())).rejects.toThrow('NOT_FOUND')

    mocks.perfilDetalleAdmin.mockResolvedValue(PERFIL_DETALLE)
    mocks.obtenerPerfilParaEditarPorId.mockResolvedValueOnce(null)
    await expect(PaginaEditar(params())).rejects.toThrow('NOT_FOUND')
  })

  it('exporta metadata privada y force-dynamic', () => {
    expect(metadataEditar).toEqual({
      title: 'Editar perfil',
      robots: { index: false, follow: false },
    })
    expect(dynamicEditar).toBe('force-dynamic')
  })
})

describe('ficha del perfil con acceso a edición', () => {
  it('el admin ve el enlace Editar perfil sin sección de verificación de email', async () => {
    const html = renderFicha(
      await PaginaPerfil({ ...params(), searchParams: Promise.resolve({}) }),
    )

    expect(html).toContain(
      '<a href="/admin/perfiles/p1/editar" class="btn-secundario">Editar perfil</a>',
    )
    expect(html).not.toContain('id="verificar-email"')
    expect(html).not.toContain('Verificar email a mano')
    expect(html).not.toContain('Sin verificar')
    expect(html).not.toContain('Verificado el')
  })

  it('muestra Sin email cuando el email es el placeholder interno', async () => {
    mocks.perfilDetalleAdmin.mockResolvedValue({
      ...PERFIL_DETALLE,
      user: {
        ...PERFIL_DETALLE.user,
        email: 'carlos-ramirez@sin-email.poliserviciosnoa.invalid',
        emailVerified: null,
      },
    })

    const html = renderFicha(
      await PaginaPerfil({ ...params(), searchParams: Promise.resolve({}) }),
    )

    expect(html).toContain('Sin email')
    expect(html).not.toContain('.invalid')
  })

  it('el moderador no ve el enlace Editar perfil', async () => {
    mocks.exigirAccesoPagina.mockResolvedValue(MODERADOR)

    const html = renderFicha(
      await PaginaPerfil({ ...params(), searchParams: Promise.resolve({}) }),
    )

    expect(html).not.toContain('/admin/perfiles/p1/editar')
    expect(html).not.toContain('Editar perfil')
    expect(html).not.toContain('id="verificar-email"')
    expect(html).not.toContain('Verificar email a mano')
    expect(html).toContain('Carlos Ramírez')
  })
})
