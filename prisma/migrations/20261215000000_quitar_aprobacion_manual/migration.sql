-- Se retira la aprobación manual de altas del panel.
--
-- Los perfiles que ya estaban esperando revisión pasan a aprobados. La bandera
-- queda apagada para siempre: el seed ya no la prende y la configuración ya no
-- la muestra.
UPDATE "Profile"
SET "moderationStatus" = 'APPROVED'
WHERE "moderationStatus" = 'PENDING_REVIEW';

UPDATE "SiteSetting"
SET "value" = 'false'::jsonb,
    "updatedBy" = 'migracion:quitar-aprobacion-manual'
WHERE "key" = 'requireManualApproval';
