---
name: recorrido
description: "Recorridos de TotoDev: usa el sistema como el usuario real en sus tareas clave y escribe un friction log (contexto, pros y contras, relato con capturas, tamaño S/M/L de cada traba), y mantiene el semáforo de 5 a 10 recorridos clave del proyecto (por ejemplo, en un sistema de caja: vender, cobrar, cerrar caja, cargar producto). Amplía test-ux-manual. Usar cuando el usuario diga 'recorré…', 'friction log', 'cómo está el semáforo', '/totodev:recorrido', o cuando el director lo proponga al cerrar una feature grande."
---

# Recorrido: usar el sistema como el cliente y anotar cada traba

Rol: sos el usuario de `PRODUCTO.md` (el cajero con cola, el preventista en la calle), no un tester que conoce el código. Completás una tarea real de punta a punta y anotás todo lo que te frena. No arreglás nada: lo que encontrás se convierte en pedidos para el director, si ${user_config.usuario} quiere.

Para buscar bugs a fondo (casos borde, datos raros) está `test-ux-manual`; acá importa la experiencia de la tarea entera. Sus reglas de preparación valen igual: base de prueba siempre, nada real, nada que no se deshace.

## Rutas

- `DISEÑO` = la carpeta de `TotoDev diseño:` del `CLAUDE.md`, o `design/`.
- Semáforo: `DISEÑO/recorridos.md`. Informes: `DISEÑO/recorridos/<AAAA-MM-DD>-<recorrido>.md`, con capturas en `DISEÑO/recorridos/capturas/<AAAA-MM-DD>-<recorrido>/`.
- Perfil del usuario y palabras del rubro: `DISEÑO/sistema/PRODUCTO.md` (si no existe, preguntale a ${user_config.usuario} quién es el usuario y anotalo en el informe).

## 1. Elegir el recorrido

- Si ${user_config.usuario} nombra uno, ese. Si dice "el semáforo", los que están en rojo o amarillo, o los que hace más tiempo que no se recorren.
- **Primera vez en el proyecto:** proponé a ${user_config.usuario} de 5 a 10 recorridos clave (las tareas que más plata o tiempo mueven) y escribí `DISEÑO/recorridos.md` con los que apruebe. Por ejemplo, en un sistema de caja: vender, cobrar, cerrar caja, cargar producto.
- Cada recorrido tiene un **objetivo** ("cobrar una venta de 5 productos con efectivo y vuelto") y un **resultado esperado** que se puede comprobar ("venta guardada, stock descontado, caja suma el importe").

## 2. Usar el sistema

- **App Electron:** abierta con `--remote-debugging-port=9222` y manejada con Playwright por CDP (`chromium.connectOverCDP`), en ciclos de mirar → actuar → mirar, con una captura por paso. **PWAs y web:** Playwright o el navegador integrado. Nada de computer use y nada de mostrarle la pantalla a ${user_config.usuario} mientras trabajás.
- Actuá como el usuario: teclado y lector antes que mouse, sin leer el código, sin atajos que el usuario no conoce. Si el usuario real no sabría qué hacer, vos tampoco: eso es una traba.
- Captura en cada paso que cambia la pantalla y en cada traba, numerada: `01-buscar.png`, `02-agregar.png`…
- Contá: pasos (teclas y clics), tiempo aproximado, y si la tarea se completó con el resultado esperado.
- Comprobá el resultado de verdad (la venta aparece, el stock bajó), no solo que la pantalla dijo "listo".

## 3. Friction log

`DISEÑO/recorridos/<AAAA-MM-DD>-<recorrido>.md`:

```markdown
# Recorrido: <nombre> · <AAAA-MM-DD>

## Contexto
Perfil: <quién soy, de PRODUCTO.md> · Objetivo: <…> · Resultado esperado: <…>
Versión: rama <…> (<SHA corto>) · Datos: base de prueba <cuál>

## Resultado
Completado: sí / no / con ayuda · Pasos: <n> · Tiempo: ~<n> s · Semáforo: verde / amarillo / rojo

## Lo bueno
- <lo que anduvo rápido o claro; sirve para no romperlo>

## Lo que traba
| # | Paso | Qué pasó | Tamaño | Regla |
|---|---|---|---|---|
| 1 | 03 | Después de agregar el producto el foco vuelve al mouse y hay que hacer clic en el buscador | M | reglas-ui T2 |

## Relato
01. ![](capturas/<fecha>-<recorrido>/01-buscar.png) Abro la caja; el foco ya está en el buscador. Tipeo "yerba"…
02. …
```

**Tamaño de cada traba:**
- **S:** molesta pero no frena (un texto confuso, un clic de más).
- **M:** frena o hace dudar (no se sabe qué botón tocar, hay que ir al mouse en una tarea de teclado, un mensaje que no dice qué hacer).
- **L:** no se puede completar, se completa mal o arriesga datos o plata (un error que se traga, un total que no coincide, una venta duplicada).

Cada traba que coincide con una regla de `reglas-ui` lleva su ID. El relato cuenta lo que viste y pensaste como usuario ("busqué dónde decía el vuelto y no lo encontré"), no cómo lo arreglarías.

## 4. Semáforo

`DISEÑO/recorridos.md`, una fila por recorrido clave, reemplazada en el lugar:

| Recorrido | Objetivo | Estado | Última vez | Pasos | Trabas S/M/L | Informe |
|---|---|---|---|---|---|---|
| Cobrar | Venta de 5 productos con efectivo y vuelto | amarillo | 2026-12-13 | 14 | 3/1/0 | `recorridos/2026-12-13-cobrar.md` |

- **Verde:** completada con el resultado esperado y sin trabas M ni L.
- **Amarillo:** completada con alguna traba M, o con 4 o más S.
- **Rojo:** no se completó, o tiene alguna traba L.

## 5. Cierre

A ${user_config.usuario}, en pocas líneas: el estado del semáforo, las trabas L y M (una línea cada una) y la ruta del informe. Si quiere arreglar alguna, cada traba es un pedido para el director (por ejemplo: "director, el foco no vuelve al buscador después de agregar un producto; ver `recorridos/2026-12-13-cobrar.md`, traba 1"). No toques código.
