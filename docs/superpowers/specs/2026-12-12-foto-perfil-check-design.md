# Foto de perfil y check de WhatsApp verificado

Fecha: 2026-12-12
Estado: aprobado

## Objetivo

Agregar una foto de perfil dedicada, redonda y estilo Facebook, que se vea en el
panel, en los resultados de búsqueda y en el perfil público. Reemplazar el badge
de texto largo de WhatsApp por un check azul redondo junto al nombre, con
tooltip y texto accesible.

La foto se sube aparte de la galería: no se reutiliza la primera foto, no cuenta
para el límite de 20 imágenes y no es requisito para publicar el perfil.

## Decisiones

1. **Campo propio.** `Profile.avatarUrl String?` guarda la URL de Cloudinary. Es
   independiente de `logoUrl` (logo de empresa) y de `images` (galería).
2. **Ruta propia de subida.** `/api/panel/avatar/subir` sube y guarda en un solo
   paso. No se toca la ruta de galería ni su lógica de límite.
3. **Un avatar para todos.** Personas y empresas usan `avatarUrl`. Si no hay
   avatar, se muestra la inicial en un círculo azul; en empresas se usa
   `logoUrl` como respaldo si existe.
4. **El check es solo un icono.** Círculo azul con check blanco junto al nombre.
   El texto largo “Comprobamos que este número de WhatsApp existe.” sale de la
   card y de la cabecera del perfil público. El aviso que está junto al botón de
   contacto se mantiene.
5. **Los archivos viejos no se borran.** Al reemplazar o quitar el avatar, el
   archivo anterior queda huérfano en Cloudinary, igual que la política actual
   de la galería. No se agrega `avatarPublicId` en esta etapa.

## 1. Modelo y migración

En `prisma/schema.prisma`, dentro de `Profile` y cerca de `logoUrl`:

```prisma
// Foto de perfil dedicada, redonda en la interfaz. Independiente de la
// galería: no cuenta para LIMITE_IMAGENES ni para publicar.
avatarUrl String?
```

Migración aditiva con `npm run db:migrate`. No hay backfill: los perfiles
existentes muestran la inicial hasta que suban una foto. En producción la aplica
`npm run build` con `scripts/migrate.mjs deploy`.

## 2. Subida desde el panel

### Ruta

Archivo nuevo: `src/app/api/panel/avatar/subir/route.ts`.

`POST`:

1. `getServerSession(authOptions)`. Sin sesión: `401`.
2. Busca el perfil por `userId`. Sin perfil: `404`.
3. Lee `file` del `FormData`. Si no es `Blob`: `400`.
4. `subirDesdeServidor(archivo, perfil.id)`.
5. `prisma.profile.update({ data: { avatarUrl: url } })`.
6. Responde `{ url }`.

`DELETE`:

1. Misma autenticación y búsqueda de perfil.
2. `prisma.profile.update({ data: { avatarUrl: null } })`.
3. Responde `{ ok: true }`.

Errores de subida: mismo criterio que la galería, mensaje del error si es
`Error` y `500` si no.

La ruta no valida el límite de imágenes ni llama a `sincronizarPublicacion`: el
avatar no cambia si el perfil se publica.

### Componente

Archivo nuevo: `src/components/panel/SubidorAvatar.tsx` (`'use client'`).

Props:

```ts
type Props = {
  avatarUrlInicial: string | null
  nombre: string
}
```

Contenido:

- Vista previa circular de 96 px. Si hay avatar, `next/image` con
  `object-cover`; si no, círculo azul con la inicial.
- Botón “Subir foto” o “Cambiar foto” y, si hay avatar, “Quitar”.
- Input oculto `accept="image/jpeg,image/png,image/webp"`.

Flujo de subida:

1. `esFormatoPermitido`. Formato inválido: mensaje y fin.
2. `comprimirEnCliente(archivo)`.
3. Si supera `BYTES_MAXIMOS` (5 MB): mensaje y fin.
4. `XMLHttpRequest` a `/api/panel/avatar/subir` con progreso, igual que
   `Galeria.tsx`.
5. Al terminar, actualiza la vista previa con la URL devuelta y llama a
   `router.refresh()`.

Flujo de quitado:

1. `confirm('¿Quitar tu foto de perfil?')`.
2. `fetch` con `DELETE`.
3. Estado local a `null` y `router.refresh()`.

Accesibilidad: el input tiene etiqueta, los botones tienen texto visible y el
error se anuncia en un párrafo con clase `error`, como el resto del panel.

### Página

`src/app/panel/perfil/page.tsx`:

- `obtenerPerfilParaEditar` suma `avatarUrl: true` y el tipo `EditarPerfil` suma
  `avatarUrl: string | null`.
- Arriba de `FormularioPerfil` se renderiza:

```tsx
<SubidorAvatar avatarUrlInicial={perfil.avatarUrl} nombre={perfil.name} />
```

con separación inferior (`space-y-6` o `mb-6`) para que no se pegue al
formulario.

## 3. Card de búsqueda

Archivo: `src/components/profesionales/ProfessionalCard.tsx`.

Tipo `ProfessionalCardData`: suma `avatarUrl: string | null`.

Foto grande: queda igual (`h-52`, `object-contain`).

Avatar superpuesto:

- 72 × 72 px (`h-[72px] w-[72px]`), `rounded-full`, borde de 4 px color
  `paper`, `overflow-hidden`.
- Posición: `absolute -bottom-8 left-4` dentro del contenedor relativo de la
  foto grande. En el bloque sin foto grande, el contenedor también es relativo
  para que el avatar se superponga igual.
- Imagen: `object-cover`.
- Respaldo: `profile.avatarUrl ?? (esEmpresa ? profile.logoUrl : null)`. Si no
  hay ninguna, círculo azul con la inicial. Excepción: cuando la card no tiene
  foto grande y ya muestra la banda azul con la inicial, no se repite el
  círculo; la banda hace de respaldo.

El contenido inferior suma `pt-10` para dejar lugar al avatar superpuesto.

Nombre y check:

- El nombre queda en una línea flexible con el check pegado al final.
- El check es `CheckWhatsApp` de 18 px.
- Se elimina el bloque del logo cuadrado de empresa al lado del nombre: el
  avatar ya ocupa ese rol visual.

Badges:

- Se elimina el badge de WhatsApp (`profile.whatsappVerified`).
- Se mantienen el badge de empresa verificada y el de matrícula.

## 4. Perfil público

Archivos: `src/app/p/[slug]/page.tsx` y `src/services/perfil-publico.ts`.

- `perfil-publico.ts` suma `avatarUrl: true` al `select`.
- En la cabecera navy, el bloque del logo cuadrado de empresa se reemplaza por
  un avatar circular de 96 px (`sm` 112 px), con borde blanco y `object-cover`.
  Respaldo: logo de empresa si no hay avatar; si no, inicial en círculo azul.
- El nombre (`h1`) lleva `CheckWhatsApp` de 22 px cuando
  `perfil.whatsappVerifiedAt` existe.
- Se elimina el badge de texto largo de WhatsApp de la fila de badges.
- Se mantienen los badges de empresa y matrícula.
- El aviso `AVISO_WHATSAPP` que está junto al botón de contacto no se toca.

## 5. Componente del check

Archivo nuevo: `src/components/ui/CheckWhatsApp.tsx`.

```tsx
type Props = { className?: string }
```

- `span` circular `bg-noa-blue text-white`, `inline-flex items-center
  justify-center`, tamaño por defecto `h-5 w-5`.
- `Check` de lucide adentro, `strokeWidth={3}`, ocupando ~60 % del círculo.
- `role="img"`, `aria-label="WhatsApp verificado"` y
  `title="WhatsApp verificado"`.

Se usa solo cuando el WhatsApp está verificado. No se usa para empresa
verificada ni matrícula.

## 6. Consultas y datos

- `src/server/search.ts`: agrega `avatarUrl` al tipo
  `PerfilResultadoBusqueda` y al objeto mapeado. La hidratación usa `include`,
  así que la columna ya viene.
- `src/services/resenas.ts`: `obtenerRecomendados` usa `include`, no hace falta
  tocar la consulta.
- `src/app/api/asistente/route.ts`: agrega `avatarUrl: p.avatarUrl` a los
  items.
- `src/components/busqueda/AsistenteIA.tsx`: la tarjeta de recomendación usa
  `item.avatarUrl ?? item.logoUrl` en un círculo de 40 px, con `object-cover`.
  Si no hay ninguna, queda el espacio actual sin imagen.
- `src/services/perfil-publico.ts` y `src/services/perfil.ts`: según lo dicho
  arriba.

No se toca `User.image` de NextAuth. El carrusel de destacados de la home queda
como está: no es parte de la búsqueda ni del perfil público.

## 7. Pruebas y verificación

- Actualizar `tests/professional-card.test.ts`:
  - La card muestra el avatar cuando `avatarUrl` existe.
  - Muestra la inicial cuando no hay avatar ni logo.
  - Muestra el check con `aria-label="WhatsApp verificado"` y ya no muestra el
    texto largo.
  - El logo de empresa ya no aparece como imagen cuadrada al lado del nombre.
- Agregar el campo a los datos de prueba existentes que construyan
  `ProfessionalCardData`, incluido `src/app/dev-card-preview/page.tsx`.
- `npm run typecheck` (o el script equivalente del proyecto), `npm test` y
  `npm run build`.

No se agregan tests de ruta API: el proyecto no tiene ese patrón y no se crea
infraestructura nueva para esta feature.

## 8. Fuera de alcance

- Borrar de Cloudinary el avatar reemplazado o quitado.
- Editar el avatar desde el alta administrativa.
- Recorte o encuadre manual de la foto.
- Cambiar el logo de empresa o la galería.
- Mostrar el avatar en el navbar del panel o en el dashboard.

## 9. Archivos tocados

- `prisma/schema.prisma` + migración nueva.
- `src/app/api/panel/avatar/subir/route.ts` (nuevo).
- `src/components/panel/SubidorAvatar.tsx` (nuevo).
- `src/components/ui/CheckWhatsApp.tsx` (nuevo).
- `src/app/panel/perfil/page.tsx`.
- `src/services/perfil.ts`.
- `src/services/perfil-publico.ts`.
- `src/components/profesionales/ProfessionalCard.tsx`.
- `src/app/p/[slug]/page.tsx`.
- `src/server/search.ts`.
- `src/app/api/asistente/route.ts`.
- `src/components/busqueda/AsistenteIA.tsx`.
- `src/app/dev-card-preview/page.tsx`.
- `tests/professional-card.test.ts`.
