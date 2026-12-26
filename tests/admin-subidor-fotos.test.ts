import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/image', () => ({
  default: ({ src, alt }: { src: string; alt: string }) => createElement('img', { src, alt }),
}))

import { SubidorFotosAdmin } from '@/components/admin/SubidorFotosAdmin'
import type { ImagenGaleria } from '@/schemas/galeria'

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
  {
    id: 'img-2',
    publicId: 'perfiles/p1/foto-2',
    url: 'https://res.cloudinary.com/demo/image/upload/perfiles/p1/foto-2.jpg',
    width: 800,
    height: 600,
    sortOrder: 1,
    isHidden: false,
  },
]

const AYUDA =
  'Con una foto y la descripción ya cargada, el perfil aparece en las búsquedas.'

describe('SubidorFotosAdmin con fotos iniciales', () => {
  it('muestra las fotos iniciales y el estado publicado', () => {
    const html = renderToStaticMarkup(
      createElement(SubidorFotosAdmin, {
        profileId: 'p1',
        imagenesIniciales: IMAGENES,
        publicadoInicial: true,
      }),
    )

    expect(html).toContain('Fotos: 2/20')
    expect(html).toContain('>Publicado<')
    expect(html).not.toContain('No publicado')
    expect(html).not.toContain('Falta una foto para publicar')
    expect(html).not.toContain(AYUDA)
    expect(html).toContain('foto-1.jpg')
    expect(html).toContain('foto-2.jpg')
  })

  it('sin publicar y con fotos muestra No publicado', () => {
    const html = renderToStaticMarkup(
      createElement(SubidorFotosAdmin, {
        profileId: 'p1',
        imagenesIniciales: [IMAGENES[0]!],
        publicadoInicial: false,
      }),
    )

    expect(html).toContain('Fotos: 1/20')
    expect(html).toContain('>No publicado<')
    expect(html).not.toContain('>Publicado<')
    expect(html).not.toContain(AYUDA)
  })

  it('sin props arranca vacío y muestra la ayuda', () => {
    const html = renderToStaticMarkup(createElement(SubidorFotosAdmin, { profileId: 'p1' }))

    expect(html).toContain('Fotos: 0/20')
    expect(html).toContain('>No publicado<')
    expect(html).not.toContain('>Publicado<')
    expect(html).toContain(AYUDA)
    expect(html).not.toContain('aria-pressed="true"')
  })

  it('marca la foto elegida como banner y tarjeta', () => {
    const html = renderToStaticMarkup(
      createElement(SubidorFotosAdmin, {
        profileId: 'p1',
        imagenesIniciales: IMAGENES,
        publicadoInicial: true,
        bannerImageId: 'img-1',
        cardImageId: 'img-2',
      }),
    )

    expect(html.match(/aria-pressed="true"/g)).toHaveLength(2)
    expect(html).toContain('>Banner</button>')
    expect(html).toContain('>Tarjeta</button>')
  })

  it('sin foto elegida no marca ninguna', () => {
    const html = renderToStaticMarkup(
      createElement(SubidorFotosAdmin, {
        profileId: 'p1',
        imagenesIniciales: IMAGENES,
        publicadoInicial: true,
      }),
    )

    expect(html).not.toContain('aria-pressed="true"')
    expect(html).toContain('>Banner</button>')
    expect(html).toContain('>Tarjeta</button>')
  })

  it('las fotos ocultas no ofrecen elegir banner ni tarjeta', () => {
    const html = renderToStaticMarkup(
      createElement(SubidorFotosAdmin, {
        profileId: 'p1',
        imagenesIniciales: [{ ...IMAGENES[0]!, isHidden: true }],
        publicadoInicial: false,
      }),
    )

    expect(html).not.toMatch(/>Banner<\/button>/)
    expect(html).not.toMatch(/>Tarjeta<\/button>/)
    expect(html).toContain('Borrar')
  })
})
