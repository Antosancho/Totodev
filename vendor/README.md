# Skills de terceros (vendorizadas)

Estas carpetas **no son skills registradas** del plugin: Claude Code solo registra `skills/`. El director las pasa por **ruta absoluta** a cada rol, que las lee con Read. Así no compiten con el director, no ocupan el catálogo y su `disable-model-invocation: true` no importa.

| Carpeta | Origen | Licencia | Qué hay |
|---|---|---|---|
| `pstack/skills/` | [cursor/plugins/pstack](https://github.com/cursor/plugins/tree/main/pstack), Lauren Tan | MIT (`pstack/LICENSE`) | 21 principios + 10 skills de tarea (lista en `pstack/SKILLS.txt`) |
| `cursor-team-kit/thermo-nuclear-code-quality-review/` | [cursor/plugins/cursor-team-kit](https://github.com/cursor/plugins/tree/main/cursor-team-kit), Cursor | MIT (`cursor-team-kit/LICENSE`) | Revisión de mantenibilidad (solo refactor y pre-merge de modo C) |

- **No se editan a mano.** Se actualizan con `tools\sync-terceros.ps1`. Las adaptaciones de TotoDev viven en `skills/director`, `skills/plan` y `skills/revisar`.
- Las menciones a `poteto-mode`, `arena`, `swarm`, subagentes o modelos de Cursor dentro de estos archivos **no aplican**: los roles y modelos los decide el director.
- Para sumar o sacar una skill de Pstack, editá `pstack/SKILLS.txt` y corré el script.
- Versión copiada: `pstack/UPSTREAM.txt`, `cursor-team-kit/UPSTREAM.txt`.
