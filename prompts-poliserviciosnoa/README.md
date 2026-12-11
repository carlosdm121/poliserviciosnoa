# Prompts de mejora — PoliserviciosNOA

Basados en la auditoría de poliserviciosnoa.com (dic 2026). Correr en orden, una etapa por sesión de OpenCode.

| Etapa | Qué arregla |
|---|---|
| 01 | Testimonios de relleno, errores de texto, título duplicado |
| 02 | Precio coherente: gratis 12 meses + Destacado $15.000 |
| 03 | Contacto por WhatsApp sin login + etiqueta "Nuevo" |
| 04 | Nombres capitalizados y slugs de rubros |
| 05 | Metadatos, Open Graph, sitemap, robots, JSON-LD |
| 06 | Páginas `/provincia/rubro` para SEO local |
| 07 | Aviso legal en su lugar + indicadores reales |
| 08 | Color de marca fuera del header |
| 09 | Plan Destacado y cartel después del hero |
| 10 | Captación de profesionales al estilo TodoOficio |
| 11 | Anuncios de Google AdSense |
| 99 | Auditoría sin cambios, después de cada etapa |

## Cómo usarlos
1. Copiá esta carpeta como `prompts/` en la raíz del repo.
2. Creá una rama: `git checkout -b mejoras-auditoria`
3. En OpenCode, por cada etapa:
   > Leé `prompts/00-reglas.md` y ejecutá `prompts/0X-....md`. No pases a otra etapa.
4. Al terminar, corré `prompts/99-loop-de-auditoria.md`.
5. Revisá el diff (`git diff main`) antes de hacer merge y deploy.
