# Ingreso con Google para profesionales y clientes — diseño

Fecha: 2026-12-16
Estado: aprobado

## Problema

El backend ya tiene `GoogleProvider` en Auth.js y el adaptador Prisma crea
usuarios nuevos como `CLIENT`. Faltan el botón, el alta profesional sin
contraseña y la regla de vinculación segura con cuentas existentes.

## Alcance

- Google opcional para ambos roles. Buscar y contactar por WhatsApp sigue sin
  requerir cuenta.
- Clientes: el botón "Entrá" del header inicia sesión directo con Google y
  vuelve a `/login`, que redirige por rol (`/mis-contactos` para clientes). La
  cuenta nace `CLIENT`, con email verificado y sin contraseña.
- Profesionales: los botones "Publicá tu servicio" abren un modal "Publicar
  oficio" con "Continuar con Google". Al volver de Google se muestra el mismo
  formulario de perfil, sin email ni contraseña, con nombre y email de Google.
  Al enviar se crea el `Profile` y la cuenta pasa a `PROFESSIONAL`.
- El botón de Google del modal incluye el logo oficial y el texto de la
  imagen: "Entrá para publicar", "Sin tarjeta / Sin comisiones / Lo borrás
  cuando quieras" y "¿Por qué es gratis?".
- Cuentas existentes siguen entrando con email y contraseña. Google se vincula
  automáticamente solo si el email de la cuenta ya está verificado o si la
  cuenta ya estaba vinculada a Google. Si no está verificado, se rechaza con un
  aviso en `/login`.
- Sin migración de base: se reutilizan `User.emailVerified`,
  `User.googleSub`, `Account` y `Profile.userId` único.

## Fuera de alcance

- Alta mínima tipo TucuOficios (modal con formulario dentro).
- Google obligatorio para contactar.
- Mensajería interna.

## Diseño técnico

### `src/lib/auth.ts`

- `GoogleProvider` con `allowDangerousEmailAccountLinking: true`.
- Callback `signIn`: para `account.provider === 'google'`:
  1. Si ya existe `Account` para `provider` + `providerAccountId`, permite
     (cuentas ya vinculadas siguen entrando).
  2. Si existe usuario con ese email y `emailVerified` es nulo, devuelve
     `false` (Auth.js redirige a `/login?error=AccessDenied`).
  3. En cualquier otro caso permite: usuario nuevo o cuenta verificada que se
     vincula conservando rol, perfil y contraseña.
- `adaptador.createUser`: `emailVerified: datos.emailVerified ?? new Date()`.
  Los usuarios nuevos de Google nacen con email verificado.
- Callback `session`: además de `sessionVersion`, lee `role` de la base y lo
  asigna a `session.user.role`, para que la conversión `CLIENT` →
  `PROFESSIONAL` se refleje sin reloguear.

### Alta profesional con Google

- `src/schemas/index.ts`: `registroProfesionalGoogleSchema`, igual al de alta
  profesional pero sin `email` ni `password`. Se comparte el bloque de campos
  comunes con `registroProfesionalSchema`.
- `src/app/actions/registro.ts`: `registrarProfesionalConGoogle(data)`.
  - Exige sesión (`getServerSession`) y usuario en base con `emailVerified`.
  - Rechaza si el usuario ya tiene `Profile` o su rol no es `CLIENT`.
  - Reutiliza las mismas validaciones que `registrarProfesional`: schema,
    rubros activos, bloqueos por email/WhatsApp, slug y
    `guardarPerfilEnTx`.
  - En una transacción actualiza `User.role` a `PROFESSIONAL` y crea el
    `Profile` con `moderationStatus: 'APPROVED'`.
  - No envía email de verificación (Google ya lo verificó).
  - Registra señales de riesgo como el alta normal.

### UI

- `src/components/auth/BotonGoogle.tsx`: botón cliente que llama
  `signIn('google', { callbackUrl })`, con el logo de Google.
- `src/components/auth/ModalPublicarOficio.tsx`: modal "Publicar oficio" y
  botón reutilizable `BotonPublicarServicio`. Sin sesión y con Google
  configurado abre el modal; con sesión (o sin Google) navega a `/registro`.
- `/login`: muestra el botón si `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET`
  están cargados. Muestra mensajes legibles para errores OAuth
  (`AccessDenied`, `OAuthAccountNotLinked`, genérico).
- `/registro`:
  - Sin sesión: botón de Google (si está configurado) arriba del formulario
    actual.
  - Con sesión `CLIENT`: `FormularioPerfil` en modo `google` con nombre y email
    precargados, sin campos de email ni contraseña; al enviar llama a
    `registrarProfesionalConGoogle` y recarga `/panel`.
  - Con sesión de otro rol: redirige a `rutaPorRol(role)`.

### Configuración

- Google Cloud: redirect URI
  `https://poliserviciosnoa.com/api/auth/callback/google` y
  `http://localhost:3000/api/auth/callback/google`.
- Vercel: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`. Si faltan, el botón no se
  muestra y el resto funciona igual.

## Riesgos aceptados

- Una cuenta `CLIENT` que publica pasa a `PROFESSIONAL` y deja de tener
  acciones exclusivas de cliente (votar), porque el modelo tiene un solo rol.
- El token JWT viejo mantiene `role: CLIENT` hasta el próximo login; el
  middleware permite `/panel` para ambos roles y las rutas sensibles revalidan
  contra la base.

## Pruebas

- `auth.ts`: vinculación (cuenta nueva, verificada, sin verificar, ya
  vinculada), `createUser` con email verificado, `session` con rol de base.
- Acción con Google: sin sesión, email sin verificar, con perfil existente,
  alta exitosa y actualización de rol.
- Formulario modo Google: sin campos de email/contraseña, nombre precargado.
- Página de registro: botón de Google sin sesión, formulario Google con sesión
  `CLIENT`.
- Login: mensajes de error OAuth y render del botón.
