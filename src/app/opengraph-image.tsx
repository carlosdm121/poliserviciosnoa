import { ImageResponse } from 'next/og'

/**
 * Imagen Open Graph dinámica (1200×630).
 *
 * Se sirve en `/opengraph-image` y la usan:
 * - Layout raíz (fallback global)
 * - Home
 * - /publica-tu-servicio (referencia explícita)
 *
 * Usa solo tokens CSS del sistema (navy, cyan, paper) y el logo SVG.
 * Sin dependencias externas, sin imágenes de Cloudinary.
 *
 * Next.js 15: export default function que retorna ImageResponse
 */
export const runtime = 'edge'

export default async function OGImage(): Promise<ImageResponse> {
  const Element = (
    <div
      style={{
        width: '1200px',
        height: '630px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #050B1A 0%, #0A1F4D 100%)',
        fontFamily: "'Manrope', system-ui, sans-serif",
        color: 'white',
        padding: '60px',
        boxSizing: 'border-box',
      }}
    >
      {/* Logo */}
      <svg
        width="120"
        height="120"
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ marginBottom: '24px' }}
      >
        <rect width="120" height="120" rx="24" fill="#06B6D4" />
        <path
          d="M60 30 L60 90 M30 60 L90 60"
          stroke="white"
          strokeWidth="8"
          strokeLinecap="round"
        />
      </svg>

      {/* Nombre del sitio */}
      <h1
        style={{
          fontSize: '56px',
          fontWeight: 800,
          letterSpacing: '-1px',
          margin: '0 0 16px 0',
          textAlign: 'center',
          lineHeight: 1.1,
        }}
      >
        PoliserviciosNOA
      </h1>

      {/* Tagline */}
      <p
        style={{
          fontSize: '24px',
          fontWeight: 400,
          color: '#C7D6F2',
          margin: '0 0 32px 0',
          textAlign: 'center',
          maxWidth: '800px',
        }}
      >
        El profesional que necesitás, en tu zona. Sin comisiones.
      </p>

      {/* Provincias */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          justifyContent: 'center',
          maxWidth: '900px',
        }}
      >
        {['Tucumán', 'Salta', 'Santiago del Estero', 'Catamarca', 'Jujuy'].map((prov) => (
          <span
            key={prov}
            style={{
              background: 'rgba(6, 182, 212, 0.15)',
              border: '1px solid #06B6D4',
              borderRadius: '9999px',
              padding: '8px 20px',
              fontSize: '16px',
              fontWeight: 600,
              color: '#06B6D4',
            }}
          >
            {prov}
          </span>
        ))}
      </div>
    </div>
  )

  return new ImageResponse(Element, {
    width: 1200,
    height: 630,
    emoji: 'twemoji',
  })
}