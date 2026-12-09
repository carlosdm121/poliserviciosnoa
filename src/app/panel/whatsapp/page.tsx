import { redirect } from 'next/navigation'

/**
 * La verificación de WhatsApp vive en la pantalla pública del alta.
 *
 * Quedó una sola ruta para que el enlace del mensaje, el botón del panel y
 * los requisitos de publicación apunten al mismo lugar.
 */
export default function PaginaWhatsApp(): never {
  redirect('/verificar-whatsapp')
}
