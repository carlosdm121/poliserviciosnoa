# Notificaciones in-app en la campana — Diseño

**Fecha:** 2026-12-29
**Estado:** Aprobado por el usuario (diseño), pendiente de plan de implementación.

## Contexto

Hoy la campana de la cabecera móvil (`CampanaMovil`) es un marcador honesto: no
hay backend de notificaciones y al tocarla muestra «Próximamente: pronto vas a
poder recibir avisos de tus consultas.». Aparece en `CabeceraMovil` (home móvil)
y en `CabeceraMovilGlobal` (todas las páginas públicas <768px). En escritorio
(≥768px) no hay campana.

El pedido: que a cada usuario le llegue la notificación **dentro del sitio**
(campana in-app), sin email ni push, tanto en móvil como en escritorio.

## Alcance

### Incluye

- Notificaciones persistidas por usuario, generadas por hechos reales y
  existentes del negocio:
  - **Nueva consulta:** un cliente con sesión registra contacto de WhatsApp
    sobre un perfil (`ContactIntent` nuevo en `src/services/contacto.ts`).
    Avisa al **dueño del perfil**.
  - **Reseña nueva:** un cliente crea una `ProfileReview`
    (`src/services/resenas.ts`). Avisa al **dueño del perfil**.
  - **Cuenta y pagos:** resultados de suscripción/pago y respuestas de soporte
    que hoy ya terminan en una acción sobre un usuario concreto (webhook de
    Mercado Pago en `src/services/webhook-mercadopago.ts` /
    `suscripcion.ts`, respuesta de ticket en `src/services/soporte.ts`).
    Avisa al **usuario afectado**.
- Campana real en móvil y escritorio: badge con no leídas, lista, marcar una o
  todas como leídas, y navegación al destino de cada aviso.
- Visitante anónimo: la campana sigue visible; el popover invita a ingresar
  («Ingresá para ver tus avisos») y no muestra badge.

### Fuera de alcance

- Email y push del navegador (descartados por el usuario en esta etapa).
- Tiempo real (websockets/SSE): la lista se refresca al montar el componente,
  al abrir la campana y tras marcar leídas.
- Preferencias del usuario por tipo de aviso.
- Notificaciones administrativas masivas (broadcast a todos los usuarios).

## Modelo de datos

Nueva tabla `Notification` (Prisma), migración estándar del proyecto:

| Campo | Tipo | Notas |
|---|---|---|
| `id` | `String @id @default(cuid())` | |
| `userId` | `String` → `User` (`onDelete: Cascade`) | Destinatario. |
| `tipo` | enum `NotificationTipo` (`CONSULTA`, `RESENA`, `CUENTA`) | Agrupa los tres disparadores aprobados. |
| `titulo` | `String` | Ej.: «Nueva consulta». |
| `mensaje` | `String` | Texto corto con el detalle (quién/qué). Sin datos sensibles (no teléfonos) más allá de lo que la vista ya muestra. |
| `url` | `String` | Ruta interna de destino (perfil público o panel). |
| `actorId` | `String?` | Usuario que originó el hecho, si aplica (para no autoavisarse y para contexto futuro). |
| `leidaEn` | `DateTime?` | `null` = no leída. |
| `createdAt` | `DateTime @default(now())` | |

Índices: `@@index([userId, createdAt(sort: Desc)])` y
`@@index([userId, leidaEn])` para el contador de no leídas.

La migración se genera/aplica con el flujo habitual (`prisma migrate`) y se
verifica el deploy: si el build de producción no aplica migraciones solo, el
paso queda documentado en el plan (no se asume).

## Generación de avisos

Servicio nuevo `src/services/notificaciones.ts` con una única operación
pública, pensada para llamarse **dentro de la misma transacción** del hecho
que la origina (atomicidad: o pasa el hecho y su aviso, o no pasa ninguno):

```ts
crearNotificacion(tx, { userId, tipo, titulo, mensaje, url, actorId? })
```

Reglas:

- **Nunca autoaviso:** si `actorId === userId`, no se crea nada (el código
  llamador ya lo evita en los hechos con actor; el servicio lo garantiza).
- **Sin duplicar en contactos:** `registrarContacto` ya crea un único
  `ContactIntent` por cliente/perfil/24 h; el aviso se crea solo cuando
  `intencionCreada === true`.
- **Reseñas:** una fila por reseña creada (el unique perfil+cliente ya acota).
- **Cuenta/pagos y soporte:** aviso cuando el proceso termina en un resultado
  visible para el usuario (pago acreditado/rechazado, suscripción activada o
  vencida, respuesta nueva en su ticket). Los caminos internos sin usuario
  destinatario claro no generan aviso.
- Si el destinatario no existe o el aviso no se puede crear dentro de la
  transacción, manda la atomicidad: no se inventan filas ni se tragan errores
  en silencio (mismo criterio que el resto de los servicios).

Textos (español, sin marca de terceros):

- Consulta: título «Nueva consulta», mensaje
  «{nombre del cliente} tocó WhatsApp en tu perfil.», `url` → `/panel`.
- Reseña: título «Reseña nueva», mensaje
  «{nombre} te dejó una reseña de {rating}★: “{extracto}”.» (extracto corto y
  saneado), `url` → perfil público del dueño (`/p/{slug}`).
- Cuenta: título según hecho («Pago acreditado», «Suscripción activada»,
  «Respuesta de soporte», etc.), `url` → sección correspondiente del panel o
  del ticket.

## API

Rutas route handlers de Next (API routes existentes del proyecto), con sesión
obligatoria (`getServerSession` con la configuración actual):

- `GET /api/notificaciones` → `{ items: NotificationItem[], noLeidas: number }`
  con las últimas 20 notificaciones del usuario de la sesión, orden
  descendente por `createdAt`. `NotificationItem` incluye
  `id, tipo, titulo, mensaje, url, leidaEn, createdAt`.
- `PATCH /api/notificaciones` con `{ id }` marca una como leída; con
  `{ todas: true }` marca todas las no leídas. Solo afecta filas del
  usuario de la sesión (nunca por `id` ajeno).

Sin sesión → `401` (la UI lo trata como estado anónimo). Errores de servidor
→ mismo patrón de respuesta del proyecto; la campana degrada a «no pudimos
cargar tus avisos» sin romper la página.

## UI

Se renombra `CampanaMovil` → `CampanaNotificaciones` (mismo directorio
`src/components/home/mobile/`), porque deja de ser solo móvil. Actualizar los
tres puntos de uso: `CabeceraMovil`, `CabeceraMovilGlobal` y el `Header` de
escritorio/tablet (hoy sin campana).

Comportamiento:

- Botón `aria-label="Notificaciones"` con badge de no leídas (oculto si 0;
  `9+` si más de 9). `aria-haspopup`/`aria-expanded` como hoy.
- Popover (mismo patrón visual y de cierre que el actual: Escape, clic fuera,
  botón ✕):
  - **Con sesión y avisos:** lista de hasta 20 (punto indicador en no leídas,
    fecha/hora simple en formato local). Clic en un aviso → `PATCH` leído +
    navegación a su `url`. Botón «Marcar todas leídas» visible si hay no
    leídas.
  - **Con sesión y sin avisos:** «No tenés avisos todavía.».
  - **Anónimo o error de carga:** «Ingresá para ver tus avisos.» con enlace a
    `/login` (o mensaje de error suave, según el caso).
- Carga de datos: al montar (para el badge) y al abrir. Sin polling ni
  websockets en esta etapa.
- Accesibilidad: foco visible, targets ≥44px, `role="status"`/lista con
  etiquetas claras; el badge es decorativo (`aria-hidden`) y el estado se
  anuncia por el `aria-label` del botón.
- Sin cambios de diseño fuera de la campana: reutiliza colores tokens
  (`noa-blue`, `bg-paper`, `line-card`) y el popover existente.

## Flujo de datos

```text
Hecho real (contacto / reseña / pago / ticket)
  → servicio del dominio crea el hecho + crearNotificacion(tx, ...)
  → fila Notification (userId = destinatario)
  → GET /api/notificaciones alimenta badge y popover de CampanaNotificaciones
  → clic → PATCH leída + navegación a url
```

## Tests

Siguiendo los patrones existentes (Vitest + mocks de Prisma, sin DB real):

1. `crearNotificacion`: crea la fila dentro de la tx dada; no crea autoaviso
   (`actorId === userId`); tipos y campos correctos.
2. Generadores: contacto con `intencionCreada` crea aviso al dueño y contacto
   repetido dentro de 24 h no; reseña crea aviso al dueño; (cuenta/pagos y
   soporte: los caminos con resultado visible crean el aviso correcto).
3. API: sin sesión → 401; con sesión devuelve ítems y `noLeidas` solo del
   usuario; `PATCH {id}` marca solo si es propia; `PATCH {todas:true}` marca
   todas las del usuario.
4. Componente: badge visible/oculto según `noLeidas` (incl. `9+`), lista
   renderizada, clic marca leída y navega, estado vacío y estado anónimo.
5. Verificación manual en navegador (360px y escritorio): con cuenta de dev,
   generar una consulta/reseña de prueba y ver el aviso, marcar leído y
   comprobar que el badge baja. Capturas antes de pedir aprobación de commit.

## Riesgos y notas

- **Migración en producción:** confirmar en el plan cómo se aplica en el
  deploy de Vercel; sin migración aplicada, la feature no debe romper el
  resto del sitio (los `crearNotificacion` van dentro de las transacciones de
  los hechos — si la tabla no existe en un entorno, esos hechos fallarían; por
  eso el orden de deploy es: migración primero, código después, o en el mismo
  despliegue si el pipeline lo garantiza).
- **Volumen:** sin límite de retención en esta etapa; 20 por lectura alcanza
  para v1. Si crece, se agrega limpieza por cron (ya hay `CronJobRun`).
- **Privacidad:** los mensajes no incluyen teléfono ni email del actor.
