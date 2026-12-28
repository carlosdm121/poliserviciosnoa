# Home móvil estilo Mercado Libre — diseño

Fecha: 2026-12-28
Alcance: home pública (`/`) en viewports menores a `768px` (`md`). Escritorio y resto de las páginas no cambian.

## Objetivo

Que la home móvil de PoliserviciosNOA se parezca a la estructura de la app móvil de Mercado Libre (foto de referencia `76922.jpg`) usando marca, datos y flujos propios:

- Cabecera azul `#0159de` que se funde a blanco, logo circular, buscador redondeado “Buscar servicios” y campana.
- Selector de ubicación, categorías deslizables con activa subrayada, banner “Publicá tu servicio” y accesos rápidos deslizables.
- Grilla de dos columnas con alturas variables (tipo masonry), carrusel de novedades, bloque “Urgencias 24 hs”, Destacados primero y debajo los demás profesionales reales de la home.
- Barra inferior fija: Inicio, Buscar, Publicar, Favoritos y Más.
- Sin scroll horizontal de página a 360px ni desbordes en ningún breakpoint.

## Decisiones aprobadas

1. **Marcadores claros para funciones inexistentes.** No hay backend de notificaciones, favoritos, promos públicas ni flag de urgencias. Campana y Favoritos muestran un aviso accesible “Próximamente”. Urgencias 24 hs lleva badge “Próximamente” y enlaces a rubros reales. El carrusel de novedades usa tarjetas informativas de funciones reales, sin precios, descuentos ni valoraciones inventadas.
2. **Se conservan todas las secciones de la home en móvil**, incluido el Asistente IA. En escritorio todas quedan exactamente iguales.
3. **Orden de profesionales en móvil:** primero Destacados, luego los no destacados que ya alimentan “Los mejor valorados” en la home, sin repetir perfiles, con un máximo de 12 tarjetas de profesionales en total.
4. **Sin huecos blancos:** si faltan tarjetas o la cantidad queda impar, se completan las celdas con tarjetas reales de CTA/información (por ejemplo “Publicá tu servicio” o “Ver todos”). Nunca se inventan profesionales.
5. **Copia de seguridad antes de editar.** El commit y push quedan para después de mostrar la captura responsive y obtener aprobación.

## Enfoque elegido

**Home móvil dedicada con ramas responsive y componentes reutilizados.** La home renderiza la experiencia móvil dentro de contenedores `md:hidden` y mantiene el árbol de escritorio actual dentro de contenedores `hidden md:block`. El `Header` global se oculta solo en la home por debajo de `md`; el `Footer` se conserva con espacio inferior para la barra fija. No se crean rutas nuevas ni cambios de base de datos.

Descartado:

- Adaptar los componentes actuales con clases responsive: riesgo alto de mover escritorio.
- Ruta móvil separada: agrega complejidad de navegación, SEO y PWA sin beneficio.

## Datos y reglas

### Fuentes existentes

- `obtenerDestacadosHome(8)` en `page.tsx` (se guarda en una constante y se reutiliza en móvil y escritorio).
- `searchProfiles({})` en `page.tsx`: primera página de hasta 12 perfiles reales ordenados por ranking; de ahí sale el pool con `heartsCount > 0` que ya usa “Los mejor valorados”.
- `grupos` de Prisma con grupos y rubros activos; se agrega `icon` al `select` para los accesos rápidos.
- Indicadores reales, `AsistenteIA`, `Destacados`, `AccesosPorProvincia`, `InstalarApp`, `Cómo funciona`, `BloqueAnuncio` y CTA de publicar existentes.

### Selección móvil de profesionales

- **Destacados móviles:** `destacados.slice(0, 12)`.
- **No destacados móviles:** perfiles reales del pool de “Los mejor valorados” (`heartsCount > 0`), excluyendo por `id` los ya mostrados como Destacados; se toman hasta completar 12 en total (`12 - destacadosMostrados.length`).
- **Sin duplicados:** exclusión por `id`.
- **Relleno:** si un bloque queda con cantidad impar o faltan perfiles reales, se agrega una tarjeta de CTA real al final del bloque (no cuenta como profesional). Si no hay ningún profesional, se muestran tarjetas de CTA/estado vacío claro.
- **Destacados en escritorio:** siguen siendo los mismos 8 del carrusel actual.
- **Mejor valorados en escritorio:** siguen siendo los mismos 6 de siempre.

### Tarjetas de profesional móviles

Componente de servidor nuevo, liviano, con datos reales normalizados desde ambos tipos de perfil:

- Imagen principal (`image`) o avatar/logo; si no hay imagen, bloque de color con inicial.
- Nombre o nombre comercial, oficio (`primaryCategory`), ubicación (`baseCity`, provincia) o cobertura si existe.
- Badge “Destacado” solo en el primer bloque.
- Enlace al perfil `/${slug}`.
- Botón WhatsApp hacia `/api/contacto/${slug}`, con área táctil mínima de 44px y `aria-label` con el nombre.
- Textos largos truncados con `line-clamp` y `min-w-0`; nunca generan desborde horizontal.

## Estructura de la home móvil

Orden visual en `<768px`:

1. **Cabecera móvil propia**
   - Degradado de `#0159de` a blanco, logo existente en círculo, buscador redondeado “Buscar servicios” (submit a `/buscar?q=...`) y campana con aviso “Próximamente”.
   - Selector de ubicación que reutiliza `PROVINCIAS_UI`, `leerProvincia`, `guardarProvincia` y la navegación a `/${slug}` ya existentes.
2. **Categorías deslizables**
   - Fila horizontal con “Todo” activo subrayado y grupos/rubros reales; scroll horizontal contenido con `overflow-x-auto` y `snap`.
3. **Banner angosto “Publicá tu servicio”**
   - Usa `BotonPublicarServicio` y el flujo real existente.
4. **Accesos rápidos deslizables**
   - Rubros reales con ícono Lucide explícito (mapa acotado, sin importar la librería entera) y nombre del oficio; enlazan a `/buscar?rubro=<slug>`.
5. **Grilla de dos columnas tipo masonry**
   - **Carrusel “Novedades”:** tarjetas informativas reales (Publicá tu servicio, Asistente IA, Cómo funciona, Explorar rubros, Instalar app). Scroll-snap horizontal, sin autoplay; no usa precios ni promociones inventadas.
   - **Urgencias 24 hs:** badge “Próximamente”, texto claro de disponibilidad y enlaces solo a rubros reales de urgencia presentes en la base (plomería, electricidad, gas, cerrajería, aire acondicionado).
   - **Destacados en tu zona:** primera sección de profesionales, con los Destacados reales.
   - **Los mejor valorados:** debajo, los no destacados reales del pool existente.
6. **Resto de secciones existentes, conservadas en móvil**
   - Asistente IA (ancla `#asistente-ia`).
   - Indicadores de confianza (si cumplen el mínimo actual de 10).
   - “Hecha en Tucumán para toda la Argentina”.
   - Rubros (grupos desplegables existentes).
   - Accesos por provincia.
   - Instalar app (sin quedar tapado por la barra inferior).
   - Cómo funciona.
   - Bloque de anuncio si está configurado.
   - CTA final “¿Ofrecés un servicio?”.
   - Footer global, con padding inferior para que la barra fija no tape contenido.
7. **Barra inferior fija**
   - Inicio (`/`), Buscar (`/buscar`), Publicar (flujo real), Favoritos (aviso “Próximamente”) y Más (hoja con enlaces reales: Mi cuenta/Ingresar según sesión, Centro de ayuda, Contactanos, Cómo funciona y Rubros).
   - Respeta `env(safe-area-inset-bottom)` y deja padding inferior en el contenido.

El hero actual (slideshow + buscador + doble puerta) se muestra solo en escritorio; en móvil su función la cumple la cabecera nueva. El resto de las secciones no se elimina.

## Escritorio y otras páginas

- Todo el árbol actual de `page.tsx` queda dentro de un contenedor `hidden md:block` con el mismo orden y clases.
- La capa móvil usa `md:hidden`.
- `Header` global: se agrega ocultamiento `max-md:hidden` únicamente cuando `pathname === '/'`.
- `Footer` global: sin cambios visuales en escritorio ni en otras páginas; en home móvil recibe espacio inferior para la barra fija.
- `InstalarApp`: prop opcional para elevarse sobre la barra inferior solo en home móvil; en escritorio y otras páginas mantiene `bottom-4`.
- `/buscar`, landings provinciales, perfiles, panel y resto de rutas no se tocan.

## Responsive, accesibilidad y buenas prácticas

- **Sin desborde horizontal:** contenedores `min-w-0`, `max-w-full`, imágenes con `sizes`/`fill` o dimensiones, textos con `break-words`/`line-clamp`; los únicos `overflow-x-auto` son las filas deslizables y el carrusel, con su propio ancho acotado. Verificación explícita de `document.documentElement.scrollWidth <= window.innerWidth` a 360, 390, 414, 768 y escritorio.
- **Server Components por defecto:** solo son client components las partes interactivas (cabecera con buscador/ubicación/campana y barra inferior con hoja “Más”/avisos). No se agregan dependencias.
- **Accesibilidad:** HTML semántico, un solo `h1` en el documento (el del hero de escritorio; los títulos móviles usan `h2`/`h3`), `aria-label` en botones icónicos, foco visible, cierre con Escape y clic fuera en hojas/popovers, botones de al menos 44×44px, contraste AA, `prefers-reduced-motion` respetado.
- **Imágenes:** reutilizar `next/image` con `sizes` adecuados; no usar imágenes de Mercado Libre ni su marca.
- **Carga:** se reutilizan las consultas existentes; no se agregan llamadas a base de datos por render si pueden compartirse desde `page.tsx`.
- **Pruebas:** tests unitarios/componente para la selección de perfiles (orden, deduplicación, tope 12, relleno) y para la lógica de marcadores “Próximamente”; typecheck y suite existente. Captura responsive real en 360px y escritorio; revisión visual antes de commit.

## Archivos previstos

- `src/app/page.tsx`: separar capa móvil/escritorio, preparar datos móviles y pasar props.
- `src/components/home/mobile/` (nuevos): home móvil, cabecera, tarjeta de profesional móvil, carrusel de novedades, barra inferior.
- `src/components/layout/Header.tsx`: ocultar header global solo en home móvil.
- `src/components/layout/Footer.tsx` o regla acotada equivalente: reservar espacio de barra fija en home móvil.
- `src/components/legales/InstalarApp.tsx`: prop opcional para elevarse sobre la barra.
- `src/app/globals.css`: utilidades acotadas si hacen falta (scrollbar oculta, safe-area, masonry).
- Tests nuevos junto a los existentes.
- Documentación: esta spec y el plan en `docs/superpowers/plans/`.

## Criterios de aceptación

1. A 360px y 390px la home muestra la estructura móvil pedida y se parece a la referencia en jerarquía y distribución, con marca propia.
2. No hay scroll horizontal de página a 360px ni desbordes de tarjetas, textos o botones.
3. En móvil se ven primero los Destacados y debajo los no destacados reales, sin repetidos, hasta 12 profesionales como máximo, sin huecos blancos.
4. El Asistente IA y todas las secciones actuales de la home siguen presentes en móvil; Asistente IA funciona contra `/api/asistente`.
5. El botón Publicar (banner y barra inferior) usa el flujo real existente; WhatsApp usa `/api/contacto/[slug]`; Buscar navega a `/buscar`.
6. Campana, Favoritos y Urgencias muestran “Próximamente” sin simular funciones; no hay precios, promociones ni profesionales inventados.
7. La barra inferior no tapa el footer, el aviso de instalar app ni el último contenido.
8. Escritorio (>=768px) se ve y comporta igual que antes; otras páginas móviles no cambian.
9. Typecheck y tests pasan; se muestra captura responsive antes de commit/push.
