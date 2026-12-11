-- Migración: Agregar sistema de reseñas y ranking bayesiano
-- Fecha: 2026-12-11

-- 1. Tabla de reseñas
CREATE TABLE "ProfileReview" (
    id TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileReview_pkey" PRIMARY KEY (id)
);

-- Índices
CREATE UNIQUE INDEX "ProfileReview_profileId_clientId_key" ON "ProfileReview"("profileId", "clientId");
CREATE INDEX "ProfileReview_profileId_idx" ON "ProfileReview"("profileId");
CREATE INDEX "ProfileReview_clientId_idx" ON "ProfileReview"("clientId");

-- Foreign keys
ALTER TABLE "ProfileReview" ADD CONSTRAINT "ProfileReview_profileId_fkey" 
    FOREIGN KEY ("profileId") REFERENCES "Profile"(id) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProfileReview" ADD CONSTRAINT "ProfileReview_clientId_fkey" 
    FOREIGN KEY ("clientId") REFERENCES "User"(id) ON DELETE CASCADE ON UPDATE CASCADE;

-- Trigger para updatedAt
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW."updatedAt" = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_profile_review_updated_at
    BEFORE UPDATE ON "ProfileReview"
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. Función para puntaje bayesiano
-- NOTA: v es BIGINT porque COUNT(*) devuelve BIGINT en PostgreSQL
CREATE OR REPLACE FUNCTION calcular_puntaje_bayesiano(
    v BIGINT,           -- cantidad de reseñas del perfil
    r NUMERIC,          -- promedio del perfil
    m INTEGER DEFAULT 5,  -- mínimo de confianza
    c NUMERIC DEFAULT 4.0  -- promedio global (C = 4.0 si < 20 reseñas totales)
) RETURNS NUMERIC AS $$
BEGIN
    RETURN (v::numeric / (v + m)) * r + (m::numeric / (v + m)) * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 3. Vista materializada para perfiles con puntaje bayesiano
CREATE VIEW "ProfileConPuntaje" AS
SELECT 
    p.id,
    p."heartsCount",
    COALESCE(r.cantidad, 0) as cantidad_resenas,
    COALESCE(r.promedio, 0) as promedio_resenas,
    CASE 
        WHEN COALESCE(r.cantidad, 0) = 0 THEN 0
        ELSE calcular_puntaje_bayesiano(
            r.cantidad, 
            r.promedio, 
            5, 
            (SELECT COALESCE(AVG(r2.promedio), 4.0) 
             FROM (
               SELECT AVG(rating)::numeric as promedio
               FROM "ProfileReview" pr
               JOIN "Profile" p2 ON pr."profileId" = p2.id
               WHERE p2."isPublished" = true AND p2."moderationStatus" = 'APPROVED'
             ) r2)
        )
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

-- 4. Trigger para actualizar heartsCount basado en reseñas (opcional)
-- Nota: heartsCount sigue siendo el contador de "corazones" (likes), 
-- las reseñas son independientes