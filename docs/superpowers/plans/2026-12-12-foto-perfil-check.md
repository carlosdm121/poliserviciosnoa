# Foto de perfil y check verificado — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Agregar una foto de perfil dedicada y redonda, visible en el panel, la búsqueda y el perfil público, y reemplazar el badge largo de WhatsApp por un check azul junto al nombre.

**Architecture:** Campo `avatarUrl` en `Profile`, ruta propia de subida desde el panel y un componente `CheckWhatsApp` reutilizable. Las consultas de búsqueda, asistente y perfil público suman el campo; la galería y su límite no se tocan.

**Tech Stack:** Next.js App Router, Prisma, Cloudinary, Tailwind, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-foto-perfil-check-design.md`

## Global Constraints

- La foto de perfil no cuenta para `LIMITE_IMAGENES` ni para publicar.
- El badge de texto largo de WhatsApp sale de la card y de la cabecera del perfil público.
- El aviso `AVISO_WHATSAPP` junto al botón de contacto se mantiene.
- El check solo aparece con WhatsApp verificado.
- Español en textos visibles y mensajes de error.

## Review Focus

- Archivo no-imagen o mayor a 5 MB al subir el avatar: mensaje claro y sin cambios en la base.
- Sesión vencida al subir o quitar: error visible, la vista previa no queda rota.
- Card sin foto grande y sin avatar: no se repite la inicial.
- Nombre largo con check: el check no se sale de la card.
- POST/DELETE al avatar sin sesión: 401 y ningún cambio.

---

### Task 1: Campo `avatarUrl` y migración

**Files:**
- Modify: `prisma/schema.prisma` (modelo `Profile`, cerca de `logoUrl`)

**Interfaces:**
- Produces: `Profile.avatarUrl: string | null` en Prisma Client.

- [ ] **Step 1:** Agregar `avatarUrl String?` a `Profile` con el comentario del spec.
- [ ] **Step 2:** Ejecutar `npm run db:migrate` y ponerle nombre `avatar-perfil`.
- [ ] **Step 3:** Verificar que `npx prisma generate` deja `avatarUrl` en el cliente.
- [ ] **Step 4:** Commit `feat: agrega avatarUrl al perfil`.

### Task 2: Check y card de búsqueda

**Files:**
- Create: `src/components/ui/CheckWhatsApp.tsx`
- Modify: `src/components/profesionales/ProfessionalCard.tsx`
- Modify: `src/app/dev-card-preview/page.tsx`
- Test: `tests/professional-card.test.ts`

**Interfaces:**
- Produces: `CheckWhatsApp({ className }: { className?: string })`.
- Produces: `ProfessionalCardData.avatarUrl: string | null`.

- [ ] **Step 1:** Actualizar el test: esperar `aria-label="WhatsApp verificado"`, avatar cuando hay `avatarUrl`, inicial cuando no hay foto ni avatar, y ausencia del texto largo.
- [ ] **Step 2:** Correr el test y verlo fallar por el campo/check faltante.
- [ ] **Step 3:** Crear `CheckWhatsApp` y actualizar la card: avatar de 72 px superpuesto, nombre con check, sin badge largo ni logo cuadrado al lado del nombre.
- [ ] **Step 4:** Agregar `avatarUrl: null` a los datos de `dev-card-preview`.
- [ ] **Step 5:** Correr `npx vitest run tests/professional-card.test.ts` y verlo pasar.
- [ ] **Step 6:** Commit `feat: avatar y check en la card de búsqueda`.

### Task 3: Perfil público

**Files:**
- Modify: `src/services/perfil-publico.ts`
- Modify: `src/app/p/[slug]/page.tsx`

**Interfaces:**
- Consumes: `CheckWhatsApp`, `Profile.avatarUrl`.

- [ ] **Step 1:** Sumar `avatarUrl: true` al `select` del perfil público.
- [ ] **Step 2:** Reemplazar el logo cuadrado por el avatar redondo con respaldo en logo o inicial.
- [ ] **Step 3:** Poner el check de 22 px junto al `h1` y quitar el badge largo de la cabecera, sin tocar `AVISO_WHATSAPP`.
- [ ] **Step 4:** Verificar con typecheck.
- [ ] **Step 5:** Commit `feat: avatar y check en el perfil público`.

### Task 4: Búsqueda y asistente

**Files:**
- Modify: `src/server/search.ts`
- Modify: `src/app/api/asistente/route.ts`
- Modify: `src/components/busqueda/AsistenteIA.tsx`

**Interfaces:**
- Consumes: `ProfessionalCardData.avatarUrl`.
- Produces: `avatarUrl` en los items del asistente.

- [ ] **Step 1:** Agregar `avatarUrl` al tipo y al mapeo de `search.ts`.
- [ ] **Step 2:** Agregar `avatarUrl` a los items del asistente y usarlo con respaldo en `logoUrl` en la tarjeta.
- [ ] **Step 3:** Verificar con typecheck.
- [ ] **Step 4:** Commit `feat: avatar en búsqueda y asistente`.

### Task 5: Subida desde el panel

**Files:**
- Create: `src/app/api/panel/avatar/subir/route.ts`
- Create: `src/components/panel/SubidorAvatar.tsx`
- Modify: `src/app/panel/perfil/page.tsx`
- Modify: `src/services/perfil.ts`

**Interfaces:**
- Consumes: `subirDesdeServidor(archivo, profileId)`, `comprimirEnCliente`, `esFormatoPermitido`, `BYTES_MAXIMOS`.
- Produces: `POST` y `DELETE` en `/api/panel/avatar/subir`.

- [ ] **Step 1:** Agregar `avatarUrl` a `obtenerPerfilParaEditar` y a `EditarPerfil`.
- [ ] **Step 2:** Crear la ruta POST/DELETE con auth, subida y guardado.
- [ ] **Step 3:** Crear `SubidorAvatar` con vista previa, validación, progreso, quitar y `router.refresh()`.
- [ ] **Step 4:** Renderizar `SubidorAvatar` arriba del formulario en `/panel/perfil`.
- [ ] **Step 5:** Verificar con typecheck.
- [ ] **Step 6:** Commit `feat: subida de foto de perfil desde el panel`.

### Task 6: Verificación completa

- [ ] **Step 1:** Correr typecheck.
- [ ] **Step 2:** Correr la suite de tests.
- [ ] **Step 3:** Correr `npm run build`.
- [ ] **Step 4:** Commit final si quedó algún ajuste.
