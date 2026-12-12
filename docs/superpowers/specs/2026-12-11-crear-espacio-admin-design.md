# Alta de espacio desde el admin igual al registro público

Fecha: 2026-12-11
Estado: aprobado

## Objetivo

Que la sección **Crear espacio** del panel de administración permita cargar un
profesional con exactamente los mismos datos que el registro público, y que el
admin pueda subirle las fotos en la misma pantalla para reducir el tiempo de
alta de personas con poco conocimiento técnico.

El cambio es general: no depende del rubro ni de la provincia.

## Decisiones

1. **Una sola fuente de verdad para el formulario.** Se reutiliza
   `FormularioPerfil` con un modo nuevo `admin`. No se duplican campos en
   `FormularioCrearEspacio`.
2. **Misma validación que el alta pública.** La acción administrativa usa
   `registroProfesionalSchema`, incluido el checkbox de términos. El admin lo
   marca en nombre del profesional, igual que hoy se acuerda de palabra.
3. **El espacio nace verificado y aprobado.** Email verificado, WhatsApp
   verificado por el admin y `moderationStatus: APPROVED`, como el alta actual.
4. **Publicación automática si está completo.** Después de crear y de cada
   subida de foto se llama a `sincronizarPublicacion`. Sin foto queda oculto con
   motivo `SIN_IMAGENES`; con descripción y al menos una foto se publica.
5. **Las fotos se suben después de crear, en la misma pantalla.** No se usan
   carpetas temporales ni se mueven archivos: la galería necesita un
   `profileId` real.

## 1. Formulario

### Componente

`src/components/perfil/FormularioPerfil.tsx` suma:

```ts
modo?: 'edicion' | 'alta' | 'admin'
crearEspacioAdmin?: (datos: RegistroProfesionalInput) => Promise<Resultado<EspacioCreadoAdmin>>
```

En `modo="admin"`:

- Se muestran las mismas secciones y campos visibles del alta pública:
  - Tu cuenta: email, WhatsApp, contraseña.
  - Quién sos: tipo, nombre, descripción.
  - Redes sociales.
  - Datos de la empresa, solo si el tipo es `COMPANY`.
  - Dónde trabajás: provincia y ciudad base.
  - Qué hacés: rubro principal, secundario, subcategorías y matrícula.
  - Términos y privacidad.
- Se ocultan los campos que el alta pública tampoco pide: nombre comercial,
  tamaño del equipo, año de fundación, sitio web y cobertura adicional.
- El botón dice **Crear espacio** y, mientras envía, **Creando espacio…**.
- No inicia sesión ni redirige. Al terminar muestra el bloque de éxito.

La acción se pasa como prop desde la página servidor. Así el componente
compartido no importa Prisma ni código de administración y los tests del
registro público siguen pudiendo renderizarlo sin mocks nuevos.

### Página

`src/app/admin/espacios/page.tsx`:

- Renderiza `FormularioPerfil modo="admin"` con `catalogo.grupos` y
  `catalogo.ciudades`.
- Pasa `versionTerminos={VERSION_TERMINOS}` y
  `crearEspacioAdmin={adminCrearEspacioCompleto}`.
- Actualiza el texto de cabecera para explicar que el alta es completa y que se
  publica al instante si hay descripción y foto.

`src/components/admin/FormularioCrearEspacio.tsx` se elimina porque queda sin
uso.

## 2. Acción de administración

Archivo: `src/app/actions/admin/crear-perfil.ts`.

Nueva acción:

```ts
adminCrearEspacioCompleto(
  datos: RegistroProfesionalInput,
): Promise<Resultado<EspacioCreadoAdmin>>
```

Pasos:

1. `exigirSuperAdmin()`. Sin rol `ADMIN` no se ejecuta nada.
2. `registroProfesionalSchema.safeParse(datos)`. Es el mismo schema del alta
   pública, así que valida descripción mínima, empresa, ubicación, rubros,
   subcategorías, matrícula y términos.
3. Verifica que el email y el WhatsApp no estén bloqueados, con
   `estaBloqueado`.
4. Genera el slug con `generarSlugPerfil` y hashea la contraseña fuera de la
   transacción.
5. Dentro de una transacción:
   - Crea `User` con `emailVerified: new Date()`.
   - Crea `Profile` con `whatsappE164` cifrado, `whatsappHash`,
     `whatsappVerifiedAt`, `whatsappVerifiedBy` y moderación aprobada.
   - Llama a `guardarPerfilEnTx(tx, profile.id, perfil)` para escribir
     descripción, empresa, ubicación, rubros, subcategorías y matrícula con las
     validaciones de relaciones existentes.
   - Si `guardarPerfilEnTx` devuelve error, lanza `ErrorValidacionPerfil` para
     revertir toda la transacción.
6. Fuera de la transacción, `sincronizarPublicacion(profileId)`.
7. Devuelve `profileId`, `slug`, `email`, `whatsapp`, `password` y `nombre`.

Manejo de errores:

- `ErrorValidacionPerfil`: mensaje de validación.
- `P2002` en `email`: email ya registrado.
- `P2002` en `whatsappE164` o `whatsappHash`: WhatsApp ya registrado.
- `P2002` en `cuitHash`: CUIT ya registrado.
- `P2002` en `slug`: reintentar el alta.
- Cualquier otro error: mensaje genérico y log.

La acción vieja `adminCrearEspacio` y su wrapper de `FormData` se reemplazan por
la nueva acción. No quedan dos caminos de alta.

## 3. Fotos en la pantalla de éxito

### Componente

Nuevo `src/components/admin/SubidorFotosAdmin.tsx`:

- Recibe `profileId`.
- Permite elegir una o varias fotos JPG, PNG o WebP.
- Comprime en el cliente con `comprimirEnCliente` y valida `BYTES_MAXIMOS` y
  `LIMITE_IMAGENES`, igual que la galería del panel.
- Sube de a una con `XMLHttpRequest` a `/api/admin/galeria`, muestra progreso y
  errores claros.
- Lista las fotos subidas con miniatura y botón **Borrar**.
- Muestra el contador `n/10` y avisa cuando el perfil queda publicado.
- No reordena: la primera foto subida es la que se ve primero.

### API

Nuevo `src/app/api/admin/galeria/route.ts`:

- `POST`:
  - `exigirSuperAdmin()`.
  - Lee `profileId` y `file` del `FormData`.
  - Verifica que el perfil exista.
  - `subirDesdeServidor(archivo, profileId)`.
  - `registrarImagen(profileId, { publicId, url })`.
  - Devuelve la imagen registrada y `publicado`.
- `DELETE`:
  - `exigirSuperAdmin()`.
  - Lee `profileId` e `imageId` del JSON.
  - `eliminarImagen(profileId, imageId)`.
  - Devuelve `ok`.

La ruta no reimplementa Cloudinary ni la galería: usa los servicios existentes.
La carpeta de subida la deriva el servidor del `profileId`, y
`registrarImagen` vuelve a verificar que el recurso exista y pertenezca a ese
perfil.

### Pantalla de éxito

En `FormularioPerfil`, cuando la creación administrativa termina bien, se
muestra:

- Email, WhatsApp, clave y link del espacio.
- Botón para copiar el mensaje de bienvenida.
- `SubidorFotosAdmin` con el `profileId` recién creado.

El mensaje copiado incluye las credenciales y aclara que el email y el WhatsApp
ya están verificados.

## 4. Seguridad

- La acción de alta y la ruta de fotos exigen rol `ADMIN` leído de la base en
  cada request, no del token.
- El `profileId` lo manda el admin autenticado; no hay acceso anónimo.
- La subida a Cloudinary se firma en el servidor y la carpeta sale del
  `profileId`.
- `registrarImagen` y `eliminarImagen` validan pertenencia y existencia.
- No se agregan rutas públicas ni se toca el registro de profesionales.

## 5. Archivos

| Archivo | Cambio |
|---|---|
| `src/components/perfil/FormularioPerfil.tsx` | modo `admin`, prop de acción, bloque de éxito con fotos |
| `src/components/admin/SubidorFotosAdmin.tsx` | nuevo: subida y borrado de fotos para el admin |
| `src/app/api/admin/galeria/route.ts` | nuevo: POST y DELETE de fotos con rol admin |
| `src/app/actions/admin/crear-perfil.ts` | nueva acción completa; se retira la vieja |
| `src/app/admin/espacios/page.tsx` | renderiza el formulario compartido |
| `src/components/admin/FormularioCrearEspacio.tsx` | se elimina |
| `tests/registro-form.test.ts` | cubre el modo admin |
| `tests/admin-crear-espacio.test.ts` | valida el payload compartido y los rechazos |

## 6. Pruebas

- Render del modo admin: muestra “Tu cuenta”, descripción, términos, rubros y
  empresa condicionada; no muestra los campos exclusivos de edición.
- La acción rechaza sin sesión de admin, con términos sin aceptar, con
  descripción corta y con rubro repetido.
- La acción acepta un payload completo de persona y de empresa.
- La ruta de fotos rechaza sin rol admin.
- Verificación manual: crear un espacio completo con una foto y comprobar que
  aparece publicado en la búsqueda.
- `pnpm typecheck`, `pnpm test`, `pnpm build`.

## Fuera de alcance

- No se modifica el registro público ni el panel del profesional.
- No se agrega reordenamiento de fotos en la pantalla de creación.
- No se automatiza el envío del mensaje por WhatsApp.
- No se cambia el modelo de datos ni se agregan migraciones.
