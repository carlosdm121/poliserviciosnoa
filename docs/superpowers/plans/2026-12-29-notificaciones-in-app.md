# Notificaciones in-app en la campana — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que cada usuario reciba avisos reales dentro del sitio (campana con badge en móvil y escritorio) cuando tiene una consulta nueva, una reseña nueva o un resultado de cuenta/pagos/soporte.

**Architecture:** Tabla `Notification` por usuario; un servicio `crearNotificacion(tx, …)` llamado dentro de la misma transacción de cada hecho existente (contacto, reseña, webhook de pago, respuesta de ticket); API `GET`/`PATCH /api/notificaciones` con sesión; el componente de campana actual (`CampanaMovil`) se reemplaza por `CampanaNotificaciones`, reusable en cabecera móvil y en el `Header` de escritorio.

**Tech Stack:** Next.js (App Router) + Prisma/PostgreSQL (Supabase) + next-auth + Vitest (mocks de Prisma, sin DB real en tests) + Playwright para la verificación manual.

**Spec:** `docs/superpowers/specs/2026-12-29-notificaciones-in-app-design.md`

## Global Constraints

- Solo campana in-app: **sin email, sin push, sin websockets/SSE, sin polling** (recarga al montar, al abrir y tras marcar leídas).
- Disparadores aprobados, ni uno más: `CONSULTA` (solo cuando se crea un `ContactIntent` nuevo), `RESENA` (solo reseña **creada**, no actualizada), `CUENTA` (resultado visible de pago/suscripción o respuesta de soporte).
- **Nunca autoaviso:** si el actor es el destinatario, no se crea notificación.
- Mensajes en español rioplatense, sin teléfonos ni emails del actor; sin textos/marca de terceros.
- La API exige sesión (`getServerSession(authOptions)`, patrón de `src/app/api/contacto/[slug]/route.ts`) y **solo toca filas del usuario de la sesión**.
- `PATCH` acepta `{ id }` (una) o `{ todas: true }` (todas las no leídas); `GET` devuelve máx. 20, orden `createdAt` descendente, más `noLeidas`.
- Reutilizar tokens/patrones existentes (popover de la campana actual, targets ≥44px, foco visible). Sin dependencias nuevas.
- Migración: el `build` del proyecto ya corre `node scripts/migrate.mjs deploy` antes de `next build` (verificado en `package.json`), así que el esquema se aplica en el deploy; en local se genera con `npm run db:migrate`.
- Commits locales por tarea; el **push final solo tras aprobación del usuario**, con backup previo de los archivos a tocar y capturas entregadas.

## Review Focus

1. **Autoaviso:** el dueño tocando su propio WhatsApp o reseñando su perfil no genera ninguna fila (Task 3/4).
2. **Contacto repetido <24 h:** el segundo clic no duplica el aviso porque solo se avisa con `intencionCreada === true` (Task 3).
3. **`PATCH` con `id` ajeno:** no marca nada ni filtra existencia; la query filtra siempre por `userId` de sesión (Task 6).
4. **Webhook de Mercado Pago duplicado/replay:** el camino `accion: 'duplicado'` no crea una segunda notificación de pago (Task 5).
5. **Anónimo (sin sesión):** `GET` responde 401 y la campana muestra «Ingresá para ver tus avisos» sin romper la cabecera (Task 6/7).
6. **Reseña actualizada (upsert sobre existente):** no genera aviso nuevo (Task 4).

---

### Task 1: Modelo `Notification` y migración

**Files:**
- Modify: `prisma/schema.prisma` (relación en `model User`, modelo y enum nuevos al final, junto a los demás modelos)
- Create: `prisma/migrations/<timestamp>_notificaciones/migration.sql` (generada por `npm run db:migrate`)

**Interfaces:**
- Produces: modelo Prisma `Notification` con campos `id, userId, tipo, titulo, mensaje, url, actorId?, leidaEn?, createdAt`; enum `NotificationTipo { CONSULTA RESENA CUENTA }`; relación `User.notificaciones Notification[]`; índices `[userId, createdAt desc]` y `[userId, leidaEn]`. Lo consumen todas las tareas siguientes vía `tx.notification.create`.

- [ ] **Step 1: Agregar al schema** el enum, el modelo (con los textos de la spec: `url` ruta interna, `leidaEn null` = no leída) y la relación inversa en `model User`. Sin tocar otros modelos.
- [ ] **Step 2: Generar la migración** con `npm run db:migrate -- --name notificaciones` (usa `scripts/migrate.mjs` contra el session pooler). Verificar que el SQL solo crea la tabla/enum/índices y la FK con cascade.
- [ ] **Step 3: Validar** — Run: `npx prisma validate && npm run typecheck`. Expected: PASS. (La suite no usa DB real; `prisma generate` corre con `postinstall` y con el comando anterior vía `db:generate` si hace falta.)
- [ ] **Step 4: Commit**

```bash
git add prisma/schema.prisma prisma/migrations
git commit -m "feat(notificaciones): modelo Notification y migración"
```

### Task 2: Servicio `notificaciones` (crear, listar, marcar)

**Files:**
- Create: `src/services/notificaciones.ts`
- Test: `tests/notificaciones.test.ts` (patrón de mock de Prisma de `tests/contacto.test.ts`)

**Interfaces:**
- Consumes: `Notification`/`NotificationTipo` de Task 1; tipo transaccional `Prisma.TransactionClient`.
- Produces:
  - `crearNotificacion(tx: Prisma.TransactionClient, datos: { userId: string; tipo: NotificationTipo; titulo: string; mensaje: string; url: string; actorId?: string | null }): Promise<void>` — si `actorId === userId`, no crea nada.
  - `listarNotificaciones(userId: string): Promise<{ items: NotificationItem[]; noLeidas: number }>` — últimas 20 `createdAt desc` + conteo `leidaEn: null`. `NotificationItem = { id, tipo, titulo, mensaje, url, leidaEn: Date | null, createdAt: Date }`.
  - `marcarLeida(userId: string, id: string): Promise<void>` — `updateMany` con `where: { id, userId, leidaEn: null }`, `data: { leidaEn: new Date() }`.
  - `marcarTodasLeidas(userId: string): Promise<void>` — `updateMany` con `where: { userId, leidaEn: null }`.

- [ ] **Step 1: Escribir los tests** — `crearNotificacion` crea la fila con los campos dados dentro de la tx mockeada; con `actorId === userId` no llama a `create`. `listarNotificaciones` pide `take: 20, orderBy: { createdAt: 'desc' }` filtrado por `userId` y cuenta no leídas. `marcarLeida` usa `updateMany` con `userId` en el `where` (pincha el Review Focus 3 a nivel servicio).
- [ ] **Step 2: Run** — `npx vitest run tests/notificaciones.test.ts`. Expected: FAIL (módulo inexistente).
- [ ] **Step 3: Implementar** `src/services/notificaciones.ts` con las cuatro funciones exactas de arriba; el guard de autoaviso vive en `crearNotificacion`.
- [ ] **Step 4: Run** — mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/services/notificaciones.ts tests/notificaciones.test.ts
git commit -m "feat(notificaciones): servicio de avisos por usuario"
```

### Task 3: Aviso de consulta en `registrarContacto`

**Files:**
- Modify: `src/services/contacto.ts` (dentro de la transacción existente, tras crear el `ContactIntent`)
- Test: `tests/contacto.test.ts` (agregar casos; no reescribir los existentes)

**Interfaces:**
- Consumes: `crearNotificacion(tx, …)` de Task 2.
- Produces: aviso `CONSULTA` al `perfil.userId` solo cuando `intencionCreada === true`, con `titulo: 'Nueva consulta'`, `mensaje: '<nombre del cliente> tocó WhatsApp en tu perfil.'`, `url: '/panel'`, `actorId: params.clientId`. El nombre del cliente se lee de `prisma.user` (solo `name`) dentro de la misma llamada, fuera de la tx si hace falta; si el usuario no tiene nombre, usar «Un cliente».

- [ ] **Step 1: Escribir los tests** — (a) contacto nuevo (`vencido` true) → `tx.notification.create` con `userId` = dueño, `tipo: 'CONSULTA'`, `url: '/panel'`; (b) contacto dentro de 24 h (`vencido` false) → no crea aviso; (c) clic anónimo (`clientId` null) → no crea aviso; (d) `clientId === perfil.userId` → sin aviso (ya lo impide la guarda actual `params.clientId !== perfil.userId`; el test pincha que no se rompe).
- [ ] **Step 2: Run** — `npx vitest run tests/contacto.test.ts`. Expected: FAIL en los casos nuevos.
- [ ] **Step 3: Implementar** — tras `intencionCreada = true` y el `create` del `ContactIntent`, llamar a `crearNotificacion(tx, …)` con los valores de Interfaces. No cambiar contadores, advisory lock ni la ventana de 24 h.
- [ ] **Step 4: Run** — mismo comando. Expected: PASS (los tests viejos siguen verdes).
- [ ] **Step 5: Commit**

```bash
git add src/services/contacto.ts tests/contacto.test.ts
git commit -m "feat(notificaciones): aviso de consulta nueva al dueño del perfil"
```

### Task 4: Aviso de reseña en `crearOActualizarResena`

**Files:**
- Modify: `src/services/resenas.ts` (rama de **creación** dentro de la transacción existente de `crearOActualizarResena`)
- Test: `tests/resenas.test.ts` (crear; no hay archivo de reseñas hoy — seguir el patrón de mocks de `tests/contacto.test.ts`, conjunto mínimo)

**Interfaces:**
- Consumes: `crearNotificacion(tx, …)` de Task 2.
- Produces: aviso `RESENA` al `perfil.userId` solo en la rama create del upsert (no en update), con `titulo: 'Reseña nueva'`, `mensaje: '<nombre> te dejó una reseña de {rating}★' + (comment ? ': “{extracto}”.' : '.')` (extracto: primeros 80 caracteres del comentario, sin saltos de línea), `url: '/p/' + slug` del perfil (resolver el `slug` con un `select` mínimo; si no se puede, `url: '/panel'`), `actorId: params.clientId`.

- [ ] **Step 1: Escribir los tests** — (a) reseña nueva → aviso `RESENA` al dueño con rating en el mensaje; (b) reseña existente que se actualiza → sin aviso (pincha Review Focus 6); (c) comentario largo → extracto truncado a 80 caracteres sin saltos de línea.
- [ ] **Step 2: Run** — `npx vitest run tests/resenas.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementar** — en la rama create de la transacción, después del `profileReview.create`, llamar a `crearNotificacion(tx, …)`. Las guardas existentes (perfil publicado, no auto-reseña, contacto previo, rol CLIENT) no cambian.
- [ ] **Step 4: Run** — mismo comando + `npx vitest run tests/contacto.test.ts`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/services/resenas.ts tests/resenas.test.ts
git commit -m "feat(notificaciones): aviso de reseña nueva al dueño del perfil"
```

### Task 5: Avisos de cuenta/pagos y soporte

**Files:**
- Modify: `src/services/webhook-mercadopago.ts` (transición a pago aprobado/suscripción activa en `procesarEventoDePago` y cobros asociados, donde hoy se envía `enviarEmailPagoAprobado`)
- Modify: `src/services/soporte.ts` (`responderTicket`, dentro de su transacción)
- Test: `tests/webhook-mp.test.ts` y `tests/soporte.test.ts` (agregar casos a los archivos existentes)

**Interfaces:**
- Consumes: `crearNotificacion(tx, …)` de Task 2.
- Produces:
  - Pago: aviso `CUENTA` al `userId` del perfil acreditado, `titulo: 'Pago acreditado'`, `mensaje: 'Tu pago fue acreditado y tu plan está activo.'`, `url: '/panel/suscripcion'`, sin `actorId`. Solo en la transición real a aprobado; el camino `duplicado` no avisa.
  - Soporte: aviso `CUENTA` a `ticket.userId` (solo si no es `null` y distinto de `actor.id`), `titulo: 'Respuesta de soporte'`, `mensaje: 'Tenés una respuesta nueva en tu ticket.'`, `url: '/soporte'` (o la ruta real de detalle del ticket del usuario si existe).

- [ ] **Step 1: Escribir los tests** — webhook: pago aprobado → un aviso `CUENTA` al dueño; mismo evento repetido (`duplicado`) → ningún aviso nuevo (pincha Review Focus 4). Soporte: respuesta con `userId` → aviso al dueño del ticket; ticket sin `userId` (solo email) → sin aviso y sin error; actor = dueño → sin aviso.
- [ ] **Step 2: Run** — `npx vitest run tests/webhook-mp.test.ts tests/soporte.test.ts`. Expected: FAIL en los casos nuevos.
- [ ] **Step 3: Implementar** — webhook: llamar a `crearNotificacion` dentro de la misma transacción que acredita el pago/activa la suscripción (la que ya dispara `enviarEmailPagoAprobado`); si el proceso no usa transacción en ese punto, crear el aviso justo después de la transición confirmada y solo si `accion === 'procesado'`. Soporte: dentro de la transacción de `responderTicket`, tras crear la respuesta, si `ticket.userId && ticket.userId !== params.actor.id`.
- [ ] **Step 4: Run** — mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/services/webhook-mercadopago.ts src/services/soporte.ts tests/webhook-mp.test.ts tests/soporte.test.ts
git commit -m "feat(notificaciones): avisos de pago y respuesta de soporte"
```

### Task 6: API `/api/notificaciones`

**Files:**
- Create: `src/app/api/notificaciones/route.ts`
- Test: `tests/notificaciones-api.test.ts` (mockear `getServerSession` y el servicio; seguir el patrón de tests de rutas existentes)

**Interfaces:**
- Consumes: `listarNotificaciones`, `marcarLeida`, `marcarTodasLeidas` de Task 2; `authOptions` de `@/lib/auth`; patrón `NextResponse.json` de `src/app/api/contacto/[slug]/route.ts`.
- Produces: `GET` → 200 `{ items, noLeidas }` o 401 `{ error }`; `PATCH { id }` / `PATCH { todas: true }` → 200 `{ ok: true }`, 401 sin sesión, 400 ante body inválido. Ambos con `export const dynamic = 'force-dynamic'`.

- [ ] **Step 1: Escribir los tests** — sin sesión: GET y PATCH → 401 (pincha Review Focus 5 a nivel API). Con sesión: GET devuelve lo que retorne `listarNotificaciones(userId)`; `PATCH {id}` llama `marcarLeida(userId, id)`; `PATCH {todas:true}` llama `marcarTodasLeidas(userId)`; body `{}` → 400.
- [ ] **Step 2: Run** — `npx vitest run tests/notificaciones-api.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementar** `route.ts`: `getServerSession(authOptions)`; si no hay `session.user.id` → 401. GET delega en `listarNotificaciones`. PATCH parsea JSON con try/catch (inválido → 400) y delega según `{ todas }` / `{ id }`. Sin lógica de Prisma en la ruta.
- [ ] **Step 4: Run** — mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/app/api/notificaciones/route.ts tests/notificaciones-api.test.ts
git commit -m "feat(notificaciones): API de lista y marcado de avisos"
```

### Task 7: Componente `CampanaNotificaciones` (reemplaza a `CampanaMovil`)

**Files:**
- Create: `src/components/home/mobile/CampanaNotificaciones.tsx`
- Delete: `src/components/home/mobile/CampanaMovil.tsx`
- Modify: `src/components/home/mobile/CabeceraMovil.tsx` (import), `src/components/layout/CabeceraMovilGlobal.tsx` (import)
- Test: `tests/campana-notificaciones.test.ts`; actualizar el mock en `tests/home-movil-cabecera.test.ts` (importa/menciona `CampanaMovil`)

**Interfaces:**
- Consumes: `GET`/`PATCH /api/notificaciones` (Task 6), `useSession` de `next-auth/react`, `useRouter` de `next/navigation`.
- Produces: botón de campana reusable (mismo aspecto/posición que hoy): badge `noLeidas` (oculto en 0; `9+` si >9), popover con lista (ítem: título, mensaje, fecha local simple `toLocaleString('es-AR')`, punto si no leída), clic en ítem → `PATCH {id}` + `router.push(url)`, botón «Marcar todas leídas» si hay no leídas, estados vacío («No tenés avisos todavía.») y anónimo/error («Ingresá para ver tus avisos.» + link `/login`; error de red → «No pudimos cargar tus avisos.»). Carga: al montar y al abrir. Cierre: Escape, clic fuera, ✕ (igual que hoy). `aria-label` del botón: «Notificaciones» (+ `, N sin leer` si aplica); badge `aria-hidden`.

- [ ] **Step 1: Escribir los tests** — mockear `next-auth/react` (`useSession`) y `fetch` global: (a) anónimo → botón sin badge, popover con invitación a ingresar (pincha Review Focus 5 en UI); (b) sesión con `noLeidas: 3` → badge «3»; con 12 → «9+»; (c) lista renderiza título/mensaje de cada ítem; (d) clic en ítem → `PATCH {id}` y navegación a su `url`; (e) «Marcar todas leídas» visible solo si hay no leídas; (f) sin avisos → estado vacío. Adaptar `tests/home-movil-cabecera.test.ts` al nuevo nombre/export.
- [ ] **Step 2: Run** — `npx vitest run tests/campana-notificaciones.test.ts tests/home-movil-cabecera.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implementar** — crear `CampanaNotificaciones.tsx` reusando la estructura visual y los handlers de cierre de `CampanaMovil.tsx`; estados internos: `items`, `noLeidas`, `abierto`, `estado: 'cargando' | 'ok' | 'anon' | 'error'`. Sin sesión (`status !== 'authenticated'`) no se llama a `/api/notificaciones`. Borrar `CampanaMovil.tsx` y actualizar imports en `CabeceraMovil.tsx` y `CabeceraMovilGlobal.tsx`. Ningún otro archivo debería importar `CampanaMovil` (verificar con grep).
- [ ] **Step 4: Run** — mismo comando. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add src/components/home/mobile/CampanaNotificaciones.tsx src/components/home/mobile/CabeceraMovil.tsx src/components/layout/CabeceraMovilGlobal.tsx tests/campana-notificaciones.test.ts tests/home-movil-cabecera.test.ts
git rm src/components/home/mobile/CampanaMovil.tsx
git commit -m "feat(notificaciones): campana real con badge y lista en móvil"
```

### Task 8: Campana en el `Header` de escritorio

**Files:**
- Modify: `src/components/layout/Header.tsx` (montar `CampanaNotificaciones` junto a las acciones existentes de la barra; `Header` ya es client con `useSession`)

**Interfaces:**
- Consumes: `CampanaNotificaciones` de Task 7 (sin cambios de API).
- Produces: una sola campana visible por viewport: el `Header` ya está oculto <768px y `CabeceraMovilGlobal` solo <768px, así que no hay duplicados; verificarlo explícitamente en el paso 3.

- [ ] **Step 1: Test/regresión** — correr `npx vitest run tests/home-movil-cabecera.test.ts tests/home-movil-regresion.test.ts` y confirmar que ningún test de layout espera ausencia de campana en desktop; si alguno la afirma, actualizarlo en este paso (debe quedar como FAIL→ajuste justificado, no silencioso).
- [ ] **Step 2: Implementar** — importar y montar `<CampanaNotificaciones />` en el grupo de acciones del `Header` (mismo lugar visual que buscar/ingresar), sin tocar la lógica de sesión existente.
- [ ] **Step 3: Verificar** — correr la suite de layout/home anterior. Expected: PASS.
- [ ] **Step 4: Commit**

```bash
git add src/components/layout/Header.tsx
git commit -m "feat(notificaciones): campana también en el Header de escritorio"
```

### Task 9: Verificación completa, capturas y cierre

**Files:**
- Sin archivos nuevos salvo scripts temporales de verificación fuera del repo (patrón `C:\Users\PC\AppData\Local\Temp\opencode\verificar-*.cjs`).

- [ ] **Step 1: Suite y tipos** — Run: `npm test && npm run typecheck`. Expected: PASS (736 tests previos + los nuevos).
- [ ] **Step 2: Backup y navegador con cuenta real** — backup de los archivos tocados; levantar dev server (`npm run dev -- -H 0.0.0.0 -p 3000`, no crear otro `next dev` sobre el mismo `.next`), ingresar con una cuenta de dev (usuarios de `prisma/seed.ts` si existen; si no, registrar una por `/registro`), y desde otra cuenta/sesión cliente generar una consulta (clic WhatsApp en su perfil) y una reseña. Verificar en 360px y 1366px: badge sube, popover lista ambos avisos, clic navega y marca leído (badge baja), «Marcar todas leídas» deja el badge en 0; anónimo ve la invitación a ingresar. Guardar capturas: `campana-real-360.png`, `campana-real-1366.png`, `campana-lista-360.png`.
- [ ] **Step 3: Entregar y esperar aprobación** — listar archivos modificados, mostrar capturas y no pushear hasta el «aprobar» del usuario. Push: `git push origin main` (el build remoto aplica la migración con `migrate.mjs deploy`).
- [ ] **Step 4: Commit final si hubo ajustes de la verificación** — mismo patrón: commit local, push solo tras aprobación.
