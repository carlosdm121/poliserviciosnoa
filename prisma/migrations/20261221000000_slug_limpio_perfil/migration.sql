-- Slugs anteriores de un perfil para redirigir links ya compartidos.
CREATE TABLE "ProfileSlugAlias" (
    "slug" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProfileSlugAlias_pkey" PRIMARY KEY ("slug")
);

CREATE INDEX "ProfileSlugAlias_profileId_idx" ON "ProfileSlugAlias"("profileId");

ALTER TABLE "ProfileSlugAlias"
  ADD CONSTRAINT "ProfileSlugAlias_profileId_fkey"
  FOREIGN KEY ("profileId") REFERENCES "Profile"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

-- Pasa los perfiles existentes de `nombre-xxxx` a `nombre` limpio.
--
-- Misma regla que `slugificar` + `generarSlugPerfil`: acentos al ASCII, todo
-- lo que no sea letra/número a guion, sin guiones en los bordes y tope de 40.
-- Los homónimos reciben -2, -3... y los perfiles anonimizados (`borrado`) se
-- dejan como están. El slug viejo queda como alias del perfil.
DO $$
DECLARE
  fila RECORD;
  base TEXT;
  candidato TEXT;
  numero INTEGER;
  tomados TEXT[];
BEGIN
  SELECT COALESCE(array_agg(slug), ARRAY[]::TEXT[]) INTO tomados FROM (
    SELECT "slug" FROM "Profile"
    UNION
    SELECT "slug" FROM "ProfileSlugAlias"
  ) todos;

  FOR fila IN
    SELECT "id", "name", "slug" FROM "Profile" ORDER BY "createdAt" ASC, "id" ASC
  LOOP
    IF fila."name" = 'borrado' THEN
      CONTINUE;
    END IF;

    base := translate(
      fila."name",
      'ÁÀÄÂÃÉÈËÊÍÌÏÎÓÒÖÔÕÚÙÜÛÑÇáàäâãéèëêíìïîóòöôõúùüûñç',
      'aaaaaeeeeiiiiooooouuuuncaaaaaeeeeiiiiooooouuuunc'
    );
    base := lower(base);
    base := regexp_replace(base, '[^a-z0-9]+', '-', 'g');
    base := trim(both '-' from base);
    base := left(base, 40);
    base := regexp_replace(base, '-+$', '');
    IF base = '' THEN
      base := 'profesional';
    END IF;

    candidato := base;
    numero := 2;
    WHILE
      candidato = ANY (ARRAY[
        'admin', 'api', 'arrepentimiento', 'ayuda', 'baja', 'buscar',
        'dev-card-preview', 'invitacion', 'libro-de-quejas', 'login',
        'mis-contactos', 'no-autorizado', 'opengraph-image', 'p', 'panel',
        'politica-de-pagos', 'privacidad', 'publica-tu-servicio',
        'reenviar-verificacion', 'registro', 'solicitar-codigo-promocional',
        'soporte', 'terminos', 'verificar-email', 'verificar-whatsapp',
        'tucuman', 'buenos-aires', 'catamarca', 'chaco', 'chubut', 'caba',
        'cordoba', 'corrientes', 'entre-rios', 'formosa', 'jujuy', 'la-pampa',
        'la-rioja', 'mendoza', 'misiones', 'neuquen', 'rio-negro', 'salta',
        'san-juan', 'san-luis', 'santa-cruz', 'santa-fe',
        'santiago-del-estero', 'tierra-del-fuego'
      ])
      OR (candidato = ANY (tomados) AND candidato <> fila."slug")
    LOOP
      candidato := base || '-' || numero;
      numero := numero + 1;
    END LOOP;

    IF candidato <> fila."slug" THEN
      INSERT INTO "ProfileSlugAlias" ("slug", "profileId")
      VALUES (fila."slug", fila."id")
      ON CONFLICT ("slug") DO NOTHING;

      UPDATE "Profile" SET "slug" = candidato WHERE "id" = fila."id";
    END IF;

    IF NOT (candidato = ANY (tomados)) THEN
      tomados := array_append(tomados, candidato);
    END IF;
  END LOOP;
END $$;
