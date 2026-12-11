# 06 · Páginas de rubro por provincia (SEO local)

Seguí el loop de `00-reglas.md`. Requiere la etapa 05 terminada.

## Objetivo
Aparecer en Google para búsquedas como "plomero en Tucumán" o "electricista en Salta". Ya existen `/tucuman`, `/salta`, etc.; falta el segundo nivel.

## Tareas
1. Investigá cómo están hechas las páginas de provincia y reutilizá ese componente.
2. Creá la ruta `/[provincia]/[rubro]` (ej.: `/tucuman/plomeria`):
   - `generateStaticParams` con las 5 provincias × todos los rubros.
   - Contenido: H1 "{Rubro} en {Provincia}", la lista de profesionales filtrada y un texto breve y genérico (2 frases, sin datos inventados, sin cifras).
   - `revalidate` razonable (ej.: 3600) para que aparezcan perfiles nuevos.
3. **Regla anti contenido vacío:** si una combinación tiene 0 profesionales, mostrar un mensaje con CTA "¿Ofrecés este servicio? Publicá tu perfil" y poner `robots: { index: false }`. Solo incluir en el sitemap las combinaciones con al menos 1 perfil.
4. Desde la página de provincia, enlazá a sus rubros con profesionales. Desde cada perfil, enlazá a "{Rubro} en {Provincia}".
5. Breadcrumbs visibles (Inicio › Provincia › Rubro) + JSON-LD `BreadcrumbList`.

## Verificación
```powershell
npm run build
```
Revisá en la salida del build que se generaron las rutas. Luego:
```powershell
npm start
(Invoke-WebRequest http://localhost:3000/tucuman/electricidad).Content | Select-String "<h1|noindex"
(Invoke-WebRequest http://localhost:3000/jujuy/catering).Content | Select-String "noindex"
```

## Criterios de aceptación
- Combinaciones con perfiles: indexables y en el sitemap.
- Combinaciones vacías: `noindex` y fuera del sitemap.
