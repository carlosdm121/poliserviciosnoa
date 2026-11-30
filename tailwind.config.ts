import type { Config } from 'tailwindcss'

/**
 * Sistema visual NOA.
 *
 * Navy de marca, superficies claras y un único azul de acción. El verde queda
 * reservado al botón de WhatsApp para que el usuario siempre sepa dónde tocar.
 */
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Tinta navy: reemplaza al negro puro en texto, bordes y fondos oscuros.
        ink: '#0B1220',
        paper: '#FFFFFF',
        // Fondo de secciones y campos, un gris azulado muy suave.
        surface: '#F8FAFC',
        line: '#E2E8F0',
        muted: '#64748B',
        // ÚNICO color reservado al botón de contacto.
        whatsapp: {
          DEFAULT: '#25D366',
          dark: '#1EB455',
          contrast: '#FFFFFF',
        },
        // Colores de la marca.
        noa: {
          void: '#040A14',
          blue: '#0A84FF',
          deep: '#0757C7',
          cyan: '#22D3EE',
          silver: '#DCE6F2',
          mist: '#8FA9C2',
        },
      },
      fontFamily: {
        // Manrope para titulares: geométrica, pesada y clara en mobile.
        display: ['var(--font-display)', 'Manrope', 'system-ui', 'sans-serif'],
        sans: ['var(--font-sans)', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['clamp(2.5rem, 9vw, 5rem)', { lineHeight: '1.02', letterSpacing: '-0.035em' }],
        title: ['clamp(1.75rem, 6vw, 2.75rem)', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
        card: ['1.125rem', { lineHeight: '1.3', letterSpacing: '-0.01em' }],
      },
      boxShadow: {
        suave: '0 12px 32px -16px rgb(11 18 32 / 0.18)',
        card: '0 1px 2px 0 rgb(11 18 32 / 0.04)',
      },
      maxWidth: {
        // Texto largo en un renglón de 1600px cansa.
        prose: '42rem',
      },
    },
  },
  plugins: [],
}

export default config
