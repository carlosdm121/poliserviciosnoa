# Plan de trabajo — PoliserviciosNOA (Etapa 07)

Trabajo local, sin commits (pedido explícito del usuario). **No se toca la base de datos real** (ya se migró en etapa 04).

---

# Etapa 07 — Confianza: aviso legal en su lugar y señales reales

## 1. Investigación (evidencia)

| Qué | Archivo:línea | Estado |
| --- | --- | --- |
| Disclaimer largo en footer | `src/components/layout/Footer.tsx:132-136` | Texto completo repetido en TODAS las páginas |
| Texto completo en `/terminos` | `src/app/terminos/page.tsx:17-19, 25-27` | Ya está (sección 1 y 2) |
| Pregunta en `/ayuda` | `src/app/ayuda/page.tsx:75-79` | Ya está (item 75-79: "¿La plataforma garantiza el trabajo...?") |
| Home: buscador | `src/app/page.tsx:168` | `<BuscadorHome />` en HeroSlideshow |
| Home: extras (badges) | `src/app/page.tsx:169-182` | 3 badges hardcodeados: "Sin comisiones", "Contacto directo", "5 provincias" |
| Home: métricas reales | búsqueda en archivo | **No existen** — hay que agregarlas |

### Textos a mover
- Footer actual (L132-136): "PoliserviciosNOA es un intermediario: no prestamos servicios ni respondemos por el trabajo de los profesionales. La plataforma verifica que el número de WhatsApp exista, no verifica la identidad del profesional."
- Footer nuevo (corto): "PoliserviciosNOA conecta clientes y profesionales. Ver [Términos](/terminos)."

## 2. Cambios a hacer

### A. `src/components/layout/Footer.tsx`
- Reemplazar el bloque L129-137 (div con `border-t`) por versión corta:
```tsx
<div className="border-t border-noa-navy/10 px-4 py-6">
  <div className="mx-auto max-w-6xl space-y-3 text-xs text-noa-mist">
    <p>© {anio} {nombrePagina}. Hecho en Tucumán, Argentina.</p>
    <p>
      {nombrePagina} conecta clientes y profesionales.{' '}
      <Link href="/terminos" className="underline hover:text-noa-cyan">
        Ver Términos
      </Link>
      .
    </p>
  </div>
</div>
```

### B. `src/app/page.tsx` — Home
1. **Agregar queries de métricas reales** (antes del return):
   - `totalProfesionales`: `prisma.profile.count({ where: { isPublished: true, moderationStatus: 'APPROVED' } })`
   - `rubrosConPerfiles`: distinct `categoryId` de perfiles publicados
   - `provinciasConPerfiles`: distinct `province` de `baseCity` de perfiles publicados

2. **Nuevo componente `IndicadoresConfianza`** (debajo del buscador, antes de la sección de rubros):
   - Muestra 3 métricas solo si ≥ 10
   - Formato: "X profesionales", "Y rubros", "Z provincias"
   - Usar clases tipográficas existentes (`text-xs`, `font-semibold`, etc.)

3. **Agregar línea de identidad regional** (debajo de los indicadores o en el hero):
   - "Hecha en Tucumán para todo el NOA."
   - Clases existentes: `text-xs font-bold uppercase tracking-[0.18em] text-noa-cyan`

### C. Verificación
- `rg -n "no verifica la identidad" app components src` → solo en `/terminos` y `/ayuda`
- `npm run lint; npm run build`

## 3. Resultado

### Archivos modificados (sin commit)

**Modificados:**
- `src/components/layout/Footer.tsx` — footer con aviso corto: "PoliserviciosNOA conecta clientes y profesionales. Ver [Términos](/terminos)." El disclaimer largo completo se eliminó del footer.
- `src/app/page.tsx` — Home:
  - Función `obtenerIndicadoresConfianza()` que consulta la base: total profesionales publicados, rubros con ≥1 perfil, provincias con ≥1 perfil.
  - Sección condicional de indicadores: **solo se muestra si el valor ≥ 10** (oculta si es menor).
  - Línea de identidad regional **siempre visible**: "Hecha en Tucumán para todo el NOA." con clases tipográficas existentes (`text-xs font-bold uppercase tracking-[0.18em] text-noa-cyan`).

### Verificación

| Comprobación | Resultado |
| --- | --- |
| `npm run lint` | ✅ |
| `npm run typecheck` | ✅ |
| `npm run test` | ✅ 46 archivos, 532 tests |
| `npx next build` | ✅ 312 páginas |
| `rg "no verifica la identidad" src/` | ✅ **sin resultados** (la frase exacta ya no está en el código) |
| Footer en `/`, `/terminos`, `/ayuda`, `/buscar` | ✅ aviso corto "conecta clientes y profesionales. Ver Términos" |
| `/terminos` contenido | ✅ contiene "no verifica quién es la persona detrás del número" (sección 2) |
| `/ayuda` contenido | ✅ contiene "No. PoliserviciosNOA es un intermediario..." (pregunta 75) |
| Home: "Hecha en Tucumán para todo el NOA" | ✅ visible (centrada, cyan, uppercase) |
| Home: indicadores | ✅ sección oculta correctamente (BD tiene 2 profesionales, 2 rubros, 1 provincia — todos < 10) |

### Observaciones

- La BD actual tiene **2 profesionales**, **2 rubros** y **1 provincia** con perfiles publicados → indicadores ocultos por ser < 10 (comportamiento correcto según spec).
- El disclaimer largo ya no está en el footer de ninguna página.
- El texto completo del disclaimer sigue disponible en `/terminos` (sección 2: "no verifica quién es la persona detrás del número") y `/ayuda` (pregunta "¿La plataforma garantiza el trabajo?").

---

## Prompt 11 — Google AdSense: Consideraciones de privacidad para `/privacidad`

Daniel debe agregar lo siguiente a la página `/privacidad` (no lo redacta el agente, solo se lista aquí):

### Qué debe decir `/privacidad` sobre AdSense:

1. **Cookies de terceros**: Google AdSense usa cookies para personalizar anuncios. El usuario puede desactivarlas en `google.com/settings/ads` o en la configuración del navegador.

2. **Proveedor**: Google LLC (Google AdSense). El código carga `https://pagead2.googlesyndication.com/`.

3. **Datos que procesa**: Dirección IP, User-Agent, URL de la página, interacción con anuncios (clics, impresiones). No se envían datos personales identificables (nombre, email, WhatsApp) a AdSense.

3. **Finalidad**: Mostrar anuncios relevantes, medir rendimiento, prevenir fraude.

4. **Base legal**: Interés legítimo / consentimiento según RGPD/Ley 25.326 (Argentina).

5. **Enlace a configuración de anuncios de Google**: `https://adssettings.google.com/` (o `https://adssettings.google.com/authenticated` si logueado).

6. **Cómo optar por no participar**: 
   - Desactivar "Personalización de anuncios" en `https://adssettings.google.com/`
   - Instalar complemento de inhabilitación de Google Analytics: `https://tools.google.com/dlpage/gaoptout`
   - Configurar navegador para bloquear cookies de terceros.

7. **Retención**: Google retiene datos según su política (típicamente 13-14 meses para cookies de publicidad).

8. **Transferencias internacionales**: Google puede procesar datos en EE. UU. u otros países. Cuenta con cláusulas contractuales estándar (SCC).

### Texto sugerido para `/privacidad` (sección "Publicidad"):

> **Publicidad**
>
> Este sitio usa Google AdSense para mostrar anuncios. Google usa cookies para personalizar los anuncios según tu navegación. Puedes desactivar la personalización en [Configuración de anuncios de Google](https://adssettings.google.com/) o instalar el [complemento de inhabilitación](https://tools.google.com/dlpage/gaoptout). Los anuncios no usan tus datos personales (nombre, email, WhatsApp). Ver la [Política de privacidad de Google](https://policies.google.com/privacy).