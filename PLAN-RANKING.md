# Plan: Ranking Ponderado por Valoración (Etapa 26)

## Investigación Actual

### Sistema Actual
- **Tabla `Profile`**: campo `heartsCount` (integer) - contador simple de "corazones"
- **Tabla `ProfileVote`**: registra quién votó qué perfil (un voto por cliente por perfil)
- **Orden actual**: `heartsCount` descendente (más corazones primero)
- **No existe**: sistema de reseñas 1-5 estrellas, ni tabla de reseñas, ni promedios

### Requisitos Etapa 26
1. **Sistema de reseñas 1-5 estrellas** con texto opcional
2. **Migración SQL** con vista/función para puntaje bayesiano
3. **Orden bayesiano** en `/buscar` y páginas de provincia
5. **Función** `obtenerRecomendados({ rubro, provincia, ciudad?, limite })`

---

## Plan de Implementación

### 1. Esquema de Base de Datos (Migración Nueva)

```sql
-- Nueva tabla: ProfileReview
CREATE TABLE "ProfileReview" (
  id TEXT PRIMARY KEY,
  "profileId" TEXT NOT NULL REFERENCES "Profile"(id) ON DELETE CASCADE,
  "clientId" TEXT NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
  "rating" INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  "comment" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL
);

-- Índices
CREATE UNIQUE INDEX "ProfileReview_profileId_clientId_key" ON "ProfileReview"("profileId", "clientId");
CREATE INDEX "ProfileReview_profileId_idx" ON "ProfileReview"("profileId");
CREATE INDEX "ProfileReview_clientId_idx" ON "ProfileReview"("clientId");
```

### 2. Función SQL para Puntaje Bayesiano

```sql
-- Vista materializada o función para puntaje bayesiano
CREATE OR REPLACE FUNCTION calcular_puntaje_bayesiano(
  v INTEGER,  -- cantidad de reseñas del perfil
  r NUMERIC,  -- promedio del perfil
  m INTEGER DEFAULT 5,  -- mínimo de confianza
  c NUMERIC DEFAULT 4.0  -- promedio global (C = 4.0 si < 20 reseñas totales)
) RETURNS NUMERIC AS $$
BEGIN
  RETURN (v::numeric / (v + m)) * r + (m::numeric / (v + m)) * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Vista para perfiles con puntaje bayesiano
CREATE VIEW "ProfileConPuntaje" AS
SELECT 
  p.id,
  p."heartsCount",
  COALESCE(r.cantidad, 0) as cantidad_resenas,
  COALESCE(r.promedio, 0) as promedio_resenas,
  CASE 
    WHEN COALESCE(r.cantidad, 0) = 0 THEN 0
    ELSE calcular_puntaje_bayesiano(r.cantidad, r.promedio, 5, 
      (SELECT COALESCE(AVG(r2.promedio), 4.0) 
       FROM (
         SELECT AVG(rating)::numeric as promedio
         FROM "ProfileReview" pr
         JOIN "Profile" p2 ON pr."profileId" = p2.id
         WHERE p2."isPublished" = true AND p2."moderationStatus" = 'APPROVED'
       ) r2)
    END as puntaje_bayesiano
FROM "Profile" p
LEFT JOIN (
  SELECT 
    "profileId",
    COUNT(*) as cantidad,
    AVG(rating)::numeric as promedio
  FROM "ProfileReview"
  GROUP BY "profileId"
) r ON p.id = r."profileId"
WHERE p."isPublished" = true AND p."moderationStatus" = 'APPROVED';
```

### 3. Función `obtenerRecomendados`

```typescript
// src/services/recomendados.ts
export async function obtenerRecomendados(params: {
  rubro: string;
  provincia: Province;
  ciudad?: string;
  limite: number;
}): Promise<PerfilRecomendado[]> {
  const donde = construirDonde({ rubro: params.rubro, provincia: params.provincia, ciudad: params.ciudad });
  
  const perfiles = await prisma.$queryRaw`
    SELECT p.*, pc.puntaje_bayesiano, pc.cantidad_resenas, pc.promedio_resenas
    FROM "Profile" p
    JOIN "ProfileConPuntaje" pc ON p.id = pc.id
    WHERE ${Prisma.sql(donde)}
    ORDER BY 
      CASE WHEN pc.cantidad_resenas > 0 THEN 0 ELSE 1 END,
      pc.puntaje_bayesiano DESC,
      pc.cantidad_resenas DESC
    LIMIT ${params.limite}
  `;
  
  return perfiles.map(mapToRecomendado);
}
```

### 4. Orden en `/buscar` y Provincias

```typescript
// En searchProfiles - reemplazar orderBy simple
orderBy: [
  { cantidad_resenas: 'asc' },  // 0 reseñas al final
  { puntaje_bayesiano: 'desc' },
  { cantidad_resenas: 'desc' },
  { createdAt: 'desc' } // tiebreaker para "Nuevo" (random por día via seed)
```

Para perfiles "Nuevo" (0 reseñas): orden aleatorio por día usando `createdAt` como seed o `RANDOM()` con seed basado en fecha.

### 5. API y UI

- **POST `/api/resena`**: crear/actualizar reseña (solo clientes que contactaron)
- **GET `/api/perfil/[slug]/resenas`**: listar reseñas con paginación
- **UI**: Mostrar "4,8 de 5 · 12 opiniones" (promedio real), NO el puntaje bayesiano

---

## Archivos a Crear/Modificar

| Archivo | Acción |
|---------|--------|
| `prisma/migrations/..._add_reviews.sql` | Migración nueva |
| `src/services/resenas.ts` | CRUD reseñas + `obtenerRecomendados` |
| `src/app/api/resena/route.ts` | API CRUD reseñas |
| `src/server/search.ts` | Cambiar `orderBy` a bayesiano |
| `src/lib/perfil-publico.ts` | Helpers para mostrar promedio real |
| `src/components/perfil/ResenasPerfil.tsx` | UI reseñas en perfil |
| `src/components/busqueda/ResultadosBusqueda.tsx` | Mostrar "4,8 de 5 · 12 opiniones" |

---

## Verificación (Criterios de Aceptación)

- [ ] Migración nueva, sin modificar anteriores
- [ ] Test: A (1 reseña 5★) vs B (40 reseñas 4.8★) → B primero
- [ ] Test: C (0 reseñas) → después de A y B
- [ ] `obtenerRecomendados` existe y documentada
- [ ] `npm run lint; npm run build` pasa

---

## Próximo Paso

Crear la migración de base de datos (`prisma/migrations/..._add_reviews.sql`) y el servicio `src/services/resenas.ts`.