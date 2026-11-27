# Plantillas de permisos para OpenCode

Reducen el riesgo de que un ejecutor barato lea o mande a OpenRouter datos sensibles. Bloquean:
- **Lectura** de secretos (`.env`, `.pem`, `.key`), bases de datos (`.db`, `.sqlite`) y fotos de facturas (`evals/**/images/`, de `afinar-lectura-facturas`). El visor y el harness de `evals/` siguen accesibles.
- **Comandos de terminal** que nombran esos archivos (por ejemplo `cat .env`), y `git push`.
- Salir de la carpeta del proyecto.

Las reglas `deny` se respetan aunque se use `--auto`. **No son una barrera completa:** un comando que llegue a esos datos sin nombrarlos (un script propio, un glob más amplio) no se detecta. Por eso, en tareas con datos reales de clientes, no pongas esos datos dentro del repo.

| Versión de OpenCode | Archivo | Copiar al proyecto como |
|---|---|---|
| V1 (clave `permission`, objeto; tool `bash`) | `opencode.v1.json` | `opencode.json` |
| V2 (clave `permissions`, lista; acción `shell`) | `opencode.v2.jsonc` | `opencode.jsonc` |

Cómo saber la versión: lo explica `skills/director/references/entorno.md` (paso 0). Si el proyecto ya tiene una config de OpenCode, sumá estas reglas a mano en vez de reemplazarla. Ajustá la ruta de imágenes si las fotos viven en otra carpeta.

Fuentes: https://opencode.ai/v1/docs/permissions y https://opencode.ai/docs/permissions (V2).
