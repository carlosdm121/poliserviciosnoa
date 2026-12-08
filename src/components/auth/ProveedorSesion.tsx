'use client'

import { SessionProvider } from 'next-auth/react'

/**
 * Envuelve la app con el contexto de sesión de NextAuth.
 *
 * `SessionProvider` no se puede importar directo desde el layout (es un
 * Server Component y el contexto de React no existe ahí): hace falta este
 * componente cliente intermedio. Habilita `useSession` en el header y en
 * cualquier componente cliente que necesite saber si hay sesión.
 */
export function ProveedorSesion({ children }: { children: React.ReactNode }): React.ReactElement {
  return <SessionProvider>{children}</SessionProvider>
}
