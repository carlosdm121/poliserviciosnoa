import { Check } from 'lucide-react'

import { cn } from '@/lib/cn'

/**
 * Check azul de WhatsApp verificado, estilo Facebook.
 *
 * El texto largo de la verificación vive en el perfil público y en la
 * conversación de WhatsApp; acá alcanza con el icono y su etiqueta accesible.
 */
export function CheckWhatsApp({ className }: { className?: string }): React.ReactElement {
  return (
    <span
      role="img"
      aria-label="WhatsApp verificado"
      title="WhatsApp verificado"
      className={cn(
        'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-noa-blue text-white',
        className,
      )}
    >
      <Check aria-hidden="true" strokeWidth={3} className="h-[62%] w-[62%]" />
    </span>
  )
}
