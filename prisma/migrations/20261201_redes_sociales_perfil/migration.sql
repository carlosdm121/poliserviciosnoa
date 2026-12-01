-- Migración aditiva: redes sociales del perfil.
-- Nullable y sin backfill: los perfiles existentes quedan sin redes.
ALTER TABLE "Profile" ADD COLUMN "facebookUrl" TEXT,
ADD COLUMN "instagramUrl" TEXT;
