-- Migración: Agregar campo destacadoHasta al perfil
-- Fecha: 2026-12-11

-- Agregar campo destacadoHasta al modelo Profile
ALTER TABLE "Profile" ADD COLUMN "destacadoHasta" TIMESTAMP(3);

-- Índice para consultas rápidas de perfiles destacados vigentes
CREATE INDEX "Profile_destacadoHasta_idx" ON "Profile"("destacadoHasta");

-- Comentario: Un perfil es DESTACADO si destacadoHasta > NOW() y isPublished = true y moderationStatus = 'APPROVED'