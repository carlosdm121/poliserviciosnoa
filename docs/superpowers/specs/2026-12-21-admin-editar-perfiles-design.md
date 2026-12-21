# Edición de perfiles desde el panel de administración

Fecha: 2026-12-21
Estado: propuesto (pendiente de revisión)

## Objetivo

Que un administrador pueda editar un perfil existente sin conocer la contraseña
del profesional: tipo, nombre, descripción, datos de empresa, redes, ubicación,
cobertura, rubros, subcategorías y matrícula, más subir y borrar fotos. Al
guardar, el perfil se publica solo si cumple las mismas condiciones de siempre.
Todo queda auditado.

La edición es solo para el rol `ADMIN`. El moderador sigue viendo la ficha pero
no puede editar.

## Decisiones

1. **Página propia, no impersonación.** Se agrega
   `/admin/perfiles/[id]/editar`. "Entrar como el usuario" obligaría a manejar
   sesiones ajenas y a distinguir cada acción del profesional según quién la
   ejecuta; la página nueva no toca la sesión de nadie.
2. **Se reutilizan los componentes existentes.** `FormularioPerfil` suma un modo
   `edicion-admin` y `SubidorFotosAdmin` acepta fotos iniciales. No se duplica el
   formulario ni el subidor.
3. **Solo `ADMIN`.** La página y la acción usan `exigirAdmin` / verifican el rol
   de `exigirAccesoPagina`. El botón "Editar perfil" de la ficha solo aparece
   para `ADMIN`; si un moderador entra por URL, se lo redirige a la ficha.
4. **La contraseña no se pide ni se toca.** El formulario de edición no muestra
   la sección "Tu cuenta" (email, WhatsApp, contraseña) ni el checkbox de
   términos. Email y WhatsApp siguen gestionándose desde sus bloques actuales de
   la ficha.
5. **La URL pública no cambia.** `guardarPerfil` nunca escribe `slug`; renombrar
   el perfil no rompe enlaces ni redirecciones existentes.
6. **Misma regla de publicación.** Después de guardar se llama a
   `sincronizarPublicacion`, que publica solo si el email está verificado, hay
   rubro principal, al menos una foto, ciudad base y descripción de 20+
   caracteres, el perfil no está suspendido ni rechazado y, si la bandera de
   aprobación manual está activa, no está pendiente de aprobación. Sin email
   verificado no se agrega un atajo: la ficha ya ofrece la verificación manual
   con motivo y auditoría, y la página de edición enlaza a ese bloque.
7. **Auditoría del cambio.** El guardado administrativo escribe
   `perfil.editado_admin` en la misma transacción, con nombre y tipo antes y
   después y la lista de campos que cambiaron. No guarda teléfonos, emails ni
   valores de CUIT. Las fotos dejan `perfil.foto_subida` / `perfil.foto_borrada`
   desde la ruta admin que ya existe.
8. **Sin señales de riesgo del profesional.** El guardado administrativo no llama
   a `registrarRiesgoDelCambio`: las señales existen para detectar cambios de
   cuenta sospechosos, y el admin editando desde el panel no es uno de ellos.

## 1. Acceso y navegación

### Botón en la ficha

`src/app/admin/perfiles/[id]/page.tsx`:

- Captura el actor que ya devuelve `exigirAccesoPagina('perfiles')`.
- Si `actor.role === 'ADMIN'`, muestra un enlace **Editar perfil** hacia
  `/admin/perfiles/${perfil.id}/editar`, con el estilo de botón secundario del
  panel.
- El moderador no ve el enlace.

### Página nueva

Archivo: `src/app/admin/perfiles/[id]/editar/page.tsx`.

1. `exigirAccesoPagina('perfiles')`. Si el rol no es `ADMIN`, redirige a
   `/admin/perfiles/${id}`.
2. Carga en paralelo:
   - `perfilDetalleAdmin(id)` para nombre, `slug`, `isPublished` y
     `user.emailVerified`.
   - `obtenerPerfilParaEditarPorId(id)` para los datos del formulario.
   - `obtenerCatalogoPerfil()` para grupos y ciudades.
   - `listarImagenes(id)` para las fotos existentes.
   Si falta el perfil por cualquiera de las dos lecturas, `notFound()`.
3. Cabecera: "Editar perfil", nombre del perfil, enlace **Volver a la ficha** y
   una línea que aclare que la dirección pública no cambia al renombrar.
4. Si el email no está verificado, aviso visible: el perfil no se va a publicar
   hasta verificarlo, con enlace a
   `/admin/perfiles/${id}#verificar-email`.
5. Cuerpo:
   - `FormularioPerfil` con `modo="edicion-admin"`, `datos`, catálogo y
     `guardarPerfilAdmin={adminGuardarPerfil}`.
   - Sección "Fotos" con `SubidorFotosAdmin`, `imagenesIniciales` y
     `publicadoInicial={perfil.isPublished}`.
6. `export const dynamic = 'force-dynamic'` y metadata con `robots: noindex`.

En la ficha, el bloque "Verificar email a mano" suma `id="verificar-email"` para
que el enlace de la página de edición caiga en el formulario correcto.

## 2. Formulario

`src/components/perfil/FormularioPerfil.tsx`:

```ts
modo?: 'edicion' | 'edicion-admin' | 'alta' | 'admin' | 'google'
guardarPerfilAdmin?: (profileId: string, datos: PerfilInput) => Promise<Resultado<null>>
```

En `edicion-admin`:

- No es alta: se ocultan "Tu cuenta" y términos, igual que en `edicion`.
- Se muestran los mismos campos que la edición del profesional.
- El envío arma el mismo payload que `edicion` y llama a
  `guardarPerfilAdmin(datos.id, payload)` en vez de `guardarDatosPerfil`.
- Si falta `datos` o la prop de guardado, muestra un error y no envía.
- Botón **Guardar cambios** / **Guardando…**; al terminar, el mensaje es
  "Guardamos los cambios.". No redirige: la cabecera de la página ya tiene el
  enlace de vuelta a la ficha.
- La prop existe para que el componente compartido no importe módulos de
  administración, igual que `crearEspacioAdmin`.

## 3. Lectura del perfil por id

`src/services/perfil.ts`:

- Se extrae el `select` y el mapeo de `obtenerPerfilParaEditar` a un helper
  privado que acepta un cliente (`prisma` o `tx`) y un `where`.
- `obtenerPerfilParaEditar(userId)` conserva su firma.
- Nueva `obtenerPerfilParaEditarPorId(profileId): Promise<EditarPerfil | null>`.

Así la página y la transacción de guardado leen exactamente la misma forma de
datos que el formulario del panel.

## 4. Guardado administrativo

### Servicio

`guardarPerfil` pasa de `(profileId, entrada, ip?)` a:

```ts
type OpcionesGuardadoPerfil = {
  /** IP del cliente, solo para la señal de riesgo del flujo del profesional. */
  ip?: string
  /** Actor del panel: audita el cambio y no genera señales de riesgo. */
  admin?: ActorAuditoria
}

export async function guardarPerfil(
  profileId: string,
  entrada: PerfilInput,
  opciones: OpcionesGuardadoPerfil = {},
): Promise<Resultado<null>>
```

Dentro de la transacción, el orden no cambia:

1. `SELECT ... FOR UPDATE` de la fila del perfil.
2. Si `opciones.admin`, lee el estado anterior con el helper de lectura por id.
3. Revalida relaciones y límites.
4. Escribe con `guardarPerfilEnTx`.
5. Si `opciones.admin` y el perfil existía al bloquear la fila, registra la
   auditoría **con el `tx`**, para que el cambio y su rastro entren o fallen
   juntos.

Después de la transacción:

- `sincronizarPublicacion(profileId)` siempre.
- `registrarRiesgoDelCambio` solo si **no** hay `admin`.

`guardarDatosPerfil` (flujo del profesional) pasa a
`guardarPerfil(perfil.id, entrada, { ip: await ipDelRequest() })`. Es el único
llamador existente.

### Auditoría

Acción `perfil.editado_admin`, entidad `Profile`, `entidadId` del perfil:

```ts
antes: { nombre, tipo }
despues: { nombre, tipo, campos: ['descripción', 'rubros', ...] }
```

`campos` se calcula con un helper exportado para poder testearlo:

```ts
export function resumirCambiosPerfil(
  antes: EditarPerfil,
  despues: ReturnType<typeof perfilSchema.parse>,
): string[]
```

Compara los grupos restantes: `descripción`, `datos de empresa`, `redes`,
`ubicación`, `cobertura`, `rubros`, `subcategorías`, `matrícula`. `tipo` y
`nombre` no van en la lista porque ya están como valores en el payload. Las
listas se comparan como conjuntos (el orden no es un cambio). Los valores `null`
y `''` se consideran equivalentes. No devuelve valores, solo etiquetas.

### Acción

Archivo nuevo: `src/app/actions/admin/editar-perfil.ts` (`'use server'`).

```ts
export async function adminGuardarPerfil(
  profileId: string,
  datos: PerfilInput,
): Promise<Resultado<null>>
```

1. `exigirAdmin()`. Sin rol `ADMIN` devuelve `SIN_PERMISOS` y no escribe nada.
2. Verifica que el perfil exista; si no, `NO_ENCONTRADO`.
3. `guardarPerfil(profileId, datos, { admin: actor })`.
4. Si el resultado falla con `DESCONOCIDO`, reemplaza el mensaje por "No pudimos
   guardar el perfil. Probá de nuevo.". Los errores de validación y duplicados
   pasan tal cual.
5. `logger.info('admin: perfil editado', { admin: actor.email, profileId })`.
   Se registra el email del admin que editó; nunca el email ni el teléfono del
   profesional.

## 5. Fotos

`src/components/admin/SubidorFotosAdmin.tsx`:

```ts
type Props = {
  profileId: string
  imagenesIniciales?: ImagenGaleria[]
  publicadoInicial?: boolean
}
```

- `useState(imagenesIniciales ?? [])` y `useState(publicadoInicial ?? false)`.
- El badge de estado pasa a **Publicado** / **No publicado** (el texto actual
  "Falta una foto para publicar" es incorrecto si hay fotos y el bloqueo es el
  email).
- El resto no cambia: sube y borra contra `/api/admin/galeria`, que ya
  resincroniza la publicación y exige `exigirSuperAdmin`.

La ruta `/api/admin/galeria` suma auditoría de fotos:

- `POST` exitoso: `perfil.foto_subida`, entidad `Image`, `entidadId` de la imagen
  nueva, `despues: { profileId }`.
- `DELETE` exitoso: `perfil.foto_borrada`, entidad `Image`, `entidadId` de la
  imagen, `antes: { profileId }`.
- Si el permiso falla, no se audita nada.

Se audita también el alta desde el panel porque comparte la misma ruta; el actor
sale de `exigirSuperAdmin` y no se guardan URLs ni datos del archivo.

## 6. Publicación

No se agregan botones ni atajos. El estado sigue siendo el resultado de
`evaluarPublicacion`:

- Guardar datos puede publicar (si ya había foto y email verificado) o
  despublicar (por ejemplo, al borrar la descripción o quedar `SUSPENDED`).
- Subir la primera foto puede publicar; borrar la última despublica.
- Si el email no está verificado, el perfil queda oculto con
  `EMAIL_SIN_VERIFICAR` y el admin lo resuelve desde el bloque de verificación
  manual de la ficha.

La página de edición no muestra un badge de publicación en vivo: el estado real
se ve en la ficha, a un clic. El badge del subidor refleja el estado al cargar la
página y las respuestas de cada subida o borrado; si el guardado de datos cambia
la publicación, se actualiza al recargar.

## 7. Pruebas

### `tests/admin-editar-perfil.test.ts` (nuevo)

- Sin rol `ADMIN`: devuelve `SIN_PERMISOS` y no llama a `guardarPerfil`.
- Perfil inexistente: `NO_ENCONTRADO`, sin escritura.
- Éxito: llama a `guardarPerfil(profileId, datos, { admin: actor })` y devuelve
  `ok`.
- `DESCONOCIDO` se traduce al mensaje del panel; `VALIDACION` y `DUPLICADO`
  pasan sin cambios.

### `tests/perfil-auditoria-admin.test.ts` (nuevo)

- `resumirCambiosPerfil`: detecta cada grupo, ignora el orden de las listas y
  trata `null` y `''` como iguales. No devuelve valores.
- `guardarPerfil` con `{ admin }`: escribe `perfil.editado_admin` dentro de la
  transacción, no llama a `registrarRiesgoDelCambio` y sí a
  `sincronizarPublicacion`.
- `guardarPerfil` sin `admin`: mantiene el comportamiento actual (señal de
  riesgo, sin auditoría de edición).

### `tests/admin-galeria-auditoria.test.ts` (nuevo)

- `POST` y `DELETE` exitosos dejan la auditoría con el actor y el id de imagen.
- Sin permiso no se escribe auditoría.

### Verificación manual

- Un `ADMIN` ve el botón y edita nombre, rubros, matrícula y fotos.
- Un `MODERADOR` no ve el botón y, al entrar por URL, vuelve a la ficha.
- Renombrar no cambia la URL pública.
- Guardar con email verificado y una foto publica el perfil; sin email, sigue
  oculto y la ficha permite verificarlo a mano.
- La auditoría muestra quién editó y qué grupos cambiaron.
- `npm run typecheck` y `npm test` pasan.

## Fuera de alcance

- Impersonación o inicio de sesión como el profesional.
- Editar email, WhatsApp o contraseña desde esta pantalla.
- Cambiar el slug al renombrar.
- Elegir banner o tarjeta desde la edición.
- Borrar archivos huérfanos de Cloudinary (política actual de la galería).
- Dar permisos de edición al rol `MODERADOR`.
