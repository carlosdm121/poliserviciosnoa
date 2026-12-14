-- Fotos elegidas por el profesional para su página pública y su tarjeta.
-- Son relaciones a Image y no URLs: al borrar la foto, la selección se limpia.
ALTER TABLE "Profile" ADD COLUMN "bannerImageId" TEXT;
ALTER TABLE "Profile" ADD COLUMN "cardImageId" TEXT;

CREATE INDEX "Profile_bannerImageId_idx" ON "Profile"("bannerImageId");
CREATE INDEX "Profile_cardImageId_idx" ON "Profile"("cardImageId");

ALTER TABLE "Profile"
  ADD CONSTRAINT "Profile_bannerImageId_fkey"
  FOREIGN KEY ("bannerImageId") REFERENCES "Image"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Profile"
  ADD CONSTRAINT "Profile_cardImageId_fkey"
  FOREIGN KEY ("cardImageId") REFERENCES "Image"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Rubros retirados del catálogo. Sus subcategorías y vínculos con perfiles
-- se borran en cascada; hoy no hay perfiles asociados a ninguno de los dos.
DELETE FROM "Category"
WHERE "slug" IN ('remises-traslados', 'cadeteria-mensajeria');
