# Plan: ingreso con Google para profesionales y clientes

Spec: `docs/superpowers/specs/2026-12-16-google-oauth-design.md`

## Tarea 1 — Reglas de autenticación (`src/lib/auth.ts`)

Archivos: `src/lib/auth.ts`, `tests/auth-google.test.ts`.

1. Configurar `allowDangerousEmailAccountLinking: true` en `GoogleProvider`.
2. En `adaptador.createUser`, guardar `emailVerified: datos.emailVerified ?? new Date()`.
3. Agregar callback `signIn`:
   - `account?.provider !== 'google'` → `true`.
   - Si existe `Account` por `provider_providerAccountId` → `true`.
   - Buscar usuario por email; si existe y `emailVerified` es `null` → `false`.
   - Resto → `true`.
4. En `session`, seleccionar `{ sessionVersion: true, role: true }` y asignar
   `session.user.role = usuario.role`.
5. Test unitario con mocks de `@/lib/env` y `@/lib/prisma`:
   - provider Google con linking habilitado,
   - `createUser` marca `emailVerified` y rol `CLIENT`,
   - `signIn` permite/niega según cuenta vinculada, verificada o sin verificar,
   - `session` devuelve el rol actualizado de la base.

## Tarea 2 — Schema y acción de alta con Google

Archivos: `src/schemas/index.ts`, `src/app/actions/registro.ts`,
`tests/registro-google.test.ts`, `tests/registro-schema.test.ts`.

1. Extraer los campos comunes de alta (`whatsapp`, `aceptaTerminos`) y crear
   `registroProfesionalGoogleSchema` sin `email` ni `password`.
2. Exportar `RegistroProfesionalGoogleBorrador`.
3. En `registro.ts` agregar `registrarProfesionalConGoogle(data)`:
   - `getServerSession(authOptions)` → error `SIN_PERMISOS` sin sesión o sin
     email verificado en base.
   - Usuario inexistente, con `Profile` o con rol distinto de `CLIENT` → error.
   - Parsear con `registroProfesionalGoogleSchema`.
   - Validar rubros activos/distintos y bloqueos usando `user.email` y
     `whatsapp` del payload.
   - Transacción: `tx.user.update({ role: 'PROFESSIONAL' })`,
     `tx.profile.create(...)` y `guardarPerfilEnTx`.
   - Traducir P2002 de `whatsappE164`, `whatsappHash`, `cuitHash`, `slug` y
     `userId` a mensajes útiles.
   - Llamar `registrarRiesgoDelAlta(user.email, ip)` sin bloquear el resultado.
4. Tests: schema sin email/password, acción sin sesión, email sin verificar,
   usuario con perfil, alta exitosa (rol actualizado, perfil creado, sin email
   de verificación) y colisión de WhatsApp.

## Tarea 3 — UI de Google

Archivos: `src/components/auth/BotonGoogle.tsx`,
`src/components/auth/FormularioLogin.tsx`, `src/app/login/page.tsx`,
`src/components/perfil/FormularioPerfil.tsx`, `src/app/registro/page.tsx`.

1. `BotonGoogle`: componente cliente con `signIn('google', { callbackUrl })`,
   estado de carga y texto "Continuar con Google".
2. `/login`:
   - Pasar `googleHabilitado` (según `env.google`) a `FormularioLogin`.
   - Mostrar `BotonGoogle` arriba del formulario; sin callbackUrl explícito,
     NextAuth vuelve a `/login` y la página redirige por rol.
   - Leer `?error=` y mostrar mensaje para `AccessDenied`,
     `OAuthAccountNotLinked` y error genérico.
3. `FormularioPerfil`:
   - Nuevo modo `'google'` y props opcionales `emailGoogle`, `nombreGoogle`.
   - En modo google: nombre precargado, sección "Tu cuenta" sin inputs de
     email ni contraseña (muestra el email verificado como texto), resto del
     formulario igual al alta.
   - Enviar llama `registrarProfesionalConGoogle` con el payload sin
     email/password; al tener éxito navega a `/panel`.
4. `/registro`:
   - Leer sesión con `getServerSession(authOptions)`.
   - Sin sesión: botón Google si está configurado + formulario actual.
   - Sesión `CLIENT`: formulario modo `google` con `emailGoogle` y
     `nombreGoogle`.
   - Otro rol: `redirect(rutaPorRol(sesion.user.role))`.
5. Tests:
   - `registro-form.test.ts`: modo google sin `name="email"` ni
     `name="password"`, nombre precargado y email visible. Actualizar mock de
     `@/app/actions/registro`.
   - `registro-page.test.ts`: mockear auth y sesión; botón visible sin sesión
     con Google configurado, formulario modo google con sesión `CLIENT`.
   - `login-google.test.ts`: render del botón y mensajes de error OAuth.

## Tarea 4 — Verificación

Ejecutar:

```
npx vitest run tests/auth-google.test.ts tests/registro-google.test.ts tests/registro-form.test.ts tests/registro-page.test.ts tests/login-google.test.ts tests/registro-schema.test.ts tests/registro-errores.test.ts
npm test
npm run typecheck
npm run lint
npm run build
```

No commitear hasta confirmación del usuario.
