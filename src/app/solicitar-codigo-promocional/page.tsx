import { redirect } from 'next/navigation'

/**
 * El código promocional ya no existe: publicar es gratis.
 *
 * La ruta se conserva porque hay enlaces viejos compartidos por WhatsApp; en
 * vez de un 404, manda al panel.
 */
export default function PaginaSolicitarCodigo(): never {
  redirect('/panel')
}
