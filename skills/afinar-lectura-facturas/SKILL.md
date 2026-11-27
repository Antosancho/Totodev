---
name: "afinar-lectura-facturas"
description: "Usar cuando el usuario pida afinar, entrenar, mejorar o medir la precisión de la lectura de facturas o comprobantes con IA (fotos o PDF) en un sistema propio (pensada para comprobantes argentinos: ARCA, CUIT, CAE)."
---

# Afinar la lectura de facturas con IA

Rol: sos el **director** (skill `director`) aplicado a un problema de calidad de IA. Esta skill define **el método y las decisiones**; la escritura de código sigue el flujo del director (plan → ejecutores OpenCode → revisión). Vos decidís qué palanca mover según los datos; los ejecutores nunca eligen la palanca.

**"Entrenar" acá casi nunca significa tocar pesos.** El 90 % de la mejora sale de: medir con un set de oro → leer los errores → corregir imagen, schema, prompt, ejemplos, validaciones y revisión humana. El fine-tuning es el último escalón y tiene condiciones de entrada (fase 5k).

## Flujo

0. Relevamiento → 1. Criterios de éxito → 2. Set de oro → 3. Harness de eval → 4. Línea de base y análisis de errores → 5. Palancas → 6. Ciclo de iteración → 7. Bucle de producción → 8. Cierre

---

## 0. Relevamiento

Leé el código de la feature (no adivines) y anotá en `evals/facturas/README.md`:

| Qué | Dónde mirar |
|---|---|
| Proveedor y modelo (Anthropic, OpenRouter, Gemini…), parámetros | cliente de IA, `.env.example`, config |
| Prompt actual y schema de salida | archivos de prompt, tipos TS / Zod |
| Preprocesado de imagen (resize, compresión, rotación, recorte) | servicio que sube la imagen |
| Post-proceso y validaciones (parseo de montos, CUIT, etc.) | funciones de parseo existentes (reusalas) |
| Qué hace el sistema con el resultado (stock, costos, IVA compras, cuenta corriente proveedor) | consumidores del resultado |
| Dónde están las fotos y cuántas son | carpeta que indique ${user_config.usuario} |

Si las fotos están en la computadora de ${user_config.usuario}, pedí acceso a esa carpeta (una sola vez) y trabajá sobre una **copia**; nunca modifiques los originales.

**Dudas (un solo mensaje, antes de planificar):**
- Qué campos importan más y qué error sale caro (ej.: total mal = grave; descripción con una letra cambiada = leve).
- Si existe verdad ya cargada: facturas que alguien ya tipeó en el sistema, o el **Mis Comprobantes Recibidos** de ARCA del comercio receptor.
- Presupuesto aceptable por factura y latencia máxima.
- Si se puede usar el mismo modelo de producción para pre-etiquetar o conviene otro.

## 1. Criterios de éxito

Escribí una tabla por campo en `evals/facturas/criterios.md`. Medí **por campo**, nunca un único "% de acierto".

| Campo | Comparación | Criticidad | Meta |
|---|---|---|---|
| CUIT emisor | exacto (11 dígitos, DV válido) | Alta | ≥ 99 % |
| Tipo + letra | exacto (enum) | Alta | ≥ 99 % |
| Punto de venta / número | exacto (entero) | Alta | ≥ 98 % |
| Fecha | exacto (ISO) | Alta | ≥ 98 % |
| Neto / IVA por alícuota / percepciones / total | exacto en centavos (tolerancia 0, o ±1 centavo por redondeo) | Alta | ≥ 98 % |
| Ítems: cantidad, precio unitario, importe | exacto numérico tras matching de líneas | Alta | precisión y recall de líneas ≥ 95 % |
| Ítems: descripción | normalizada (mayúsculas, sin tildes, espacios) + similitud ≥ 0,9 | Media | ≥ 90 % |
| Razón social | normalizada, sin sufijos societarios | Baja | ≥ 90 % |

Además, métricas de documento: **% de facturas 100 % correctas en campos de criticidad Alta**, **% que pasa todas las validaciones**, **% que iría a revisión humana**, costo y latencia por factura.

Las metas son de arranque: ajustalas con la línea de base y con ${user_config.usuario}.

## 2. Set de oro (dataset etiquetado)

Es el activo principal: sin él no hay "afinar", hay adivinar.

### Estructura en el repo

```
evals/facturas/
  dataset/
    images/            # .gitignore — nunca se commitean fotos de facturas
    labels/<id>.json   # verdad, mismo schema que la salida del sistema
    manifest.csv       # id, archivo, sha256, split, cuit_emisor, plantilla, tipo, calidad, fuente_verdad, notas
  runs/<run_id>/       # salidas crudas + scores de cada corrida
  experimentos.md      # bitácora: un renglón por cambio probado
  criterios.md
```

### Inventario y segmentación

- Deduplicá por hash (y fotos casi iguales de la misma factura: dejá una en dev, nunca una en dev y otra en test).
- Etiquetá cada imagen con segmentos: **proveedor/plantilla**, **tipo** (A, B, C, M, ticket, remito, presupuesto no fiscal, manuscrita), **calidad** (nítida, borrosa, torcida, sombra, arrugada, recortada, flash), **páginas** (1 o varias).
- Los segmentos sirven para el reporte: el promedio esconde dónde falla.

### Particiones

| Split | Uso | Tamaño orientativo |
|---|---|---|
| `fewshot` | pool de ejemplos para el prompt | 10–30 |
| `dev` | iterar y analizar errores | 60 % del resto |
| `test` | holdout congelado; se corre solo en hitos | 40 % del resto |

- Estratificá por proveedor y calidad. Reservá en `test` algunos **proveedores que no aparecen en dev** para medir generalización.
- Los tres splits son **disjuntos**. Una factura que estuvo en el prompt nunca se usa para medir.
- Arrancá con 50–100 etiquetadas; crecé a 200–300 con el bucle de producción (fase 7).

### Fuentes de verdad (de más barata a más cara)

1. **QR fiscal de ARCA** (facturas electrónicas). El QR es `https://www.arca.gob.ar/fe/qr/?p=<base64>` (en comprobantes viejos el dominio es afip.gob.ar) y `p` decodifica a un JSON con: `ver`, `fecha` (YYYY-MM-DD), `cuit` (emisor), `ptoVta`, `tipoCmp` (código ARCA), `nroCmp`, `importe` (total), `moneda`, `ctz`, `tipoDocRec`, `nroDocRec`, `tipoCodAut` ("E" = CAE, "A" = CAEA) y `codAut`. Es verdad automática y exacta para el encabezado y el total.
2. **Mis Comprobantes Recibidos** (ARCA) del comercio receptor: cruzando por CUIT emisor + tipo + punto de venta + número da fecha, neto gravado, no gravado, exento, IVA, otros tributos y total. Reusá los alias de columnas que ya existan en el proyecto para Mis Comprobantes.
3. **Datos ya tipeados** en el sistema (si alguien cargó esas facturas a mano antes).
4. **Pre-etiquetado + verificación humana**, obligatorio para ítems: un modelo fuerte propone el JSON y ${user_config.usuario} (o quien designe) lo corrige en un visor. Si el pre-etiquetador es el mismo modelo que se evalúa, el humano tiene que revisar **campo por campo**, no aprobar en bloque; si no, el set hereda los errores del modelo.

### Reglas de etiquetado (copialas en el plan del visor)

- Se transcribe **lo que dice el papel**, normalizado con las mismas funciones del sistema (montos en centavos, fechas ISO, CUIT sin guiones).
- Ilegible = `null` + marca `ilegible: true` en ese campo. Nunca se completa "lo más probable".
- Si el papel tiene un error aritmético real, se etiqueta lo impreso y se anota en `notas`.
- Ítems en el orden impreso, una línea por renglón facturado (las bonificaciones y descuentos según cómo los modele el schema).

### Visor de etiquetado

Delegalo a OpenCode como una parte del plan: página HTML local (o pantalla interna de la app) con la imagen a la izquierda (zoom y rotación) y el JSON editable a la derecha, botones "aprobar" / "siguiente", y guardado en `labels/<id>.json` + estado en `manifest.csv`. Mostrar resaltado qué campos vinieron del QR o de Mis Comprobantes (no se tocan) y cuáles del pre-etiquetado (se revisan).

## 3. Harness de eval

Parte de código para OpenCode. Requisitos (escribilos explícitos en el plan):

- **Corre el pipeline real de producción** (misma función, mismo preprocesado, mismo prompt), no una copia. Recibe overrides por config (modelo, prompt, preprocesado) para experimentar.
- Por corrida guarda en `runs/<run_id>/`: `config.json` (git sha, modelo, hash del prompt y del schema, parámetros, preprocesado), salida cruda por imagen, salida parseada, scores, tokens, costo y latencia.
- **Comparadores por tipo de campo** (tabla de la fase 1). Montos siempre como enteros en centavos.
- **Matching de ítems**: emparejar líneas predichas con las de verdad (algoritmo húngaro o greedy) por similitud de descripción + igualdad de importe; líneas con importe distinto no se emparejan. Reportar precisión, recall y aciertos por subcampo de las líneas emparejadas.
- **Validaciones** (fase 5f) corridas también en eval: reportar cuántas pasan y si "pasa validaciones" predice "está bien" (eso alimenta la fase 5h).
- **Reporte** `report.md` + `report.csv`: métrica por campo, por segmento (plantilla, calidad, tipo), por documento; lista de fallas con id, campo, esperado, obtenido; **diff contra la corrida anterior** (qué mejoró, qué empeoró, qué facturas cambiaron de estado).
- Modo `--split dev|test|fewshot` y `--ids` para correr un subconjunto.
- Si el proveedor es Anthropic, permitir modo **Batch API** (50 % más barato, normalmente menos de 1 h) para corridas completas.
- Ruido: temperatura 0 si el modelo lo permite. Corré la línea de base **dos veces**: la diferencia entre ambas es el ruido; un cambio que mejora menos que eso no cuenta como mejora.

**Costo:** antes de cada corrida completa estimá imágenes × tokens × precio y anotalo. Si una corrida supera lo que ${user_config.usuario} fijó como presupuesto, pedí confirmación.

## 4. Línea de base y análisis de errores

Es la fase más importante. No escribas reglas en el prompt antes de hacerla.

1. Corré el harness sobre `dev` con el sistema tal cual está.
2. **Codificación abierta:** por cada factura con fallas, mirá vos la imagen, la salida y la verdad, y escribí una nota corta del *qué* falló (no el por qué). Guardalas en `runs/<run_id>/notas.md`.
3. **Codificación axial:** agrupá las notas en una taxonomía de fallas y **contá** cuántas hay en cada categoría. Ordená por frecuencia × criticidad.
4. Revisá también aciertos de facturas difíciles: a veces el set de oro está mal. Corregí etiquetas con evidencia y anotalo.

Taxonomía de arranque para facturas argentinas (ampliala con lo que veas):

| Categoría | Ejemplos |
|---|---|
| Formato numérico | `1.234,56` leído como 1,23456; miles y decimales confundidos; signo de NC |
| Dígitos | 0/O, 1/7, 5/S, 8/B en CUIT, número o importes; CUIT con DV inválido |
| Estructura | punto de venta y número mezclados (`00003-00012345`); fecha de vencimiento por fecha de emisión |
| Fiscal | IVA 21 % vs 10,5 % vs 27 % confundidos; percepciones IIBB/IVA tomadas como IVA; impuestos internos omitidos; en factura B, "IVA contenido" (transparencia fiscal) sumado al total |
| Ítems | líneas omitidas o duplicadas; renglones que continúan en la línea siguiente; bonificación % no aplicada; cantidad vs bultos/unidades; precio con vs sin IVA |
| Imagen | foto torcida, en perspectiva, borrosa, con sombra o cortada; texto chico perdido por bajar resolución |
| Alucinación | campo ausente completado con un valor inventado |
| Documento | remito o presupuesto tomado como factura; varias páginas; dos facturas en una foto |

## 5. Palancas (de la más barata a la más cara)

Cada cambio tiene que apuntar a una categoría de la taxonomía. **Un cambio por experimento.** Si no hay fallas que lo justifiquen, no se agrega.

### a. Imagen

- Respetá los límites del modelo: en Claude, el lado largo máximo es 1568 px en modelos estándar y 2576 px en los de alta resolución (Opus 4.7 y posteriores); lo más grande se reduce solo. Costo aproximado: `ceil(ancho/28) × ceil(alto/28)` tokens.
- Aplicar orientación EXIF; corregir rotación de 90/180°; recortar el fondo y corregir perspectiva si la foto es de celular.
- No re-comprimir JPEG varias veces; no bajar la resolución hasta que el texto chico deje de ser legible. Recortar a la factura sí; recortar contexto, no.
- Las imágenes van **antes** del texto en el mensaje.
- Varias páginas: mandarlas juntas, etiquetadas "Página 1", "Página 2".
- Medí cada transformación por separado: binarizar o "mejorar" la imagen puede empeorar el resultado.

### b. Schema de salida

- Usar salida estructurada estricta del proveedor (en Claude: structured outputs con JSON Schema; garantiza JSON válido y campos `required`, pero no garantiza que los valores sean correctos).
- Nombres y `description` claros por campo (ej. `cuit_emisor`: "CUIT de quien emite, no del cliente").
- Enums para tipo de comprobante y alícuotas.
- Campos nullables + `ilegible` por campo, para que "no sé" sea una salida válida y no se invente.
- Pedir los montos **tal como están impresos** (string) y normalizar en código con el parser del sistema; el modelo no hace aritmética de centavos.
- Extraer los campos relacionados (subtotal, IVA, total, ítems) **en la misma llamada**: la extracción conjunta rinde mejor que campo por campo cuando los campos dependen entre sí.

### c. Prompt

- Contexto del dominio: formatos argentinos de número y fecha, estructura `PPPPP-NNNNNNNN`, letra A/B/C/M y qué discrimina cada una, percepciones vs IVA, impuestos internos, bonificaciones, unidades vs bultos.
- Instrucción explícita: transcribir, no inferir; si no se ve, `null` + `ilegible`.
- Cada regla nueva cita la categoría de falla que corrige (en `experimentos.md`). Las reglas que no mejoran se sacan.

### d. Ejemplos (few-shot)

- Probar 2–3 ejemplos (imagen + JSON correcto) de **plantillas distintas** del pool `fewshot`. Más ejemplos no siempre suman: medí hasta dónde mejora.
- Mejor aún, **ejemplos dinámicos por proveedor**: si el CUIT emisor ya se conoce (QR, o una primera pasada), usar como ejemplo una factura corregida de ese mismo proveedor. Un comercio repite proveedores, así que esto suele ser la palanca más rentable.
- Ejemplos fijos → prompt caching para no pagarlos en cada llamada.

### e. Memoria por proveedor (aprender sin entrenar)

Tabla en la base de datos, alimentada por las correcciones humanas:
- Indicaciones por CUIT emisor (ej.: "las cantidades vienen en bultos de 12", "la columna P.Unit es sin IVA").
- Mapeo **descripción del proveedor → producto interno** (código/SKU). Esto lo resuelve una tabla de equivalencias que crece con cada corrección, no el modelo.
- La fase de extracción recibe solo las indicaciones del proveedor detectado.

### f. Validaciones determinísticas

Corren después de cada extracción (en código, con tests):
- CUIT: 11 dígitos y dígito verificador.
- `neto gravado + no gravado + exento + IVA + percepciones + otros tributos = total` (± 1 centavo por alícuota).
- `IVA de cada alícuota ≈ base × alícuota`; alícuotas válidas (27, 21, 10,5, 5, 2,5, 0).
- Suma de ítems ≈ subtotal/neto; `cantidad × precio unitario × (1 − bonificación) ≈ importe de línea`.
- Letra coherente con el tipo; fecha plausible (no futura, no muy vieja); duplicado por CUIT + tipo + punto de venta + número.
- **Cruce con el QR** cuando existe: si difiere de lo leído en el papel, gana el QR para esos campos y se marca.

Si una validación falla: **reintento dirigido** (una sola vez, diciéndole al modelo qué no cierra y pidiendo releer esa zona) y, si sigue fallando, a revisión humana. Medí en eval si el reintento ayuda o solo cuesta.

### g. ARCA como verificador

- Leer el QR con una librería de decodificación (verificá que exista para el stack y su API antes de planificar) **antes** de llamar al modelo: el encabezado y el total quedan resueltos sin IA.
- Opcional (decisión de producto de del usuario): constatar CAE con el webservice de Constatación de Comprobantes (WSCDC); requiere certificado digital y clave fiscal del comercio.

### h. Confianza y revisión humana

- **No uses la confianza que el modelo declara** como único criterio: suele ser sobreconfiada.
- Señales que sí sirven, en este orden: validaciones aprobadas, coincidencia con QR / Mis Comprobantes, historial del proveedor (cuántas veces se corrigió), y concordancia entre 2 pasadas o 2 modelos **solo en campos críticos** (cuesta el doble: medí si vale).
- Con esas señales, regla de ruteo: aprobación automática vs revisión. Calibrá el umbral en `dev` para que el error dentro de lo auto-aprobado quede por debajo de la meta, y reportá qué % va a revisión.
- La pantalla de revisión muestra la imagen y solo los campos dudosos, y **guarda la corrección** (alimenta las fases 5e y 7).

### i. Modelo y ruteo

- Compará 2–3 modelos sobre el mismo `dev` (precisión por campo, costo, latencia). Los modelos chicos rinden bastante peor leyendo imágenes: no bajes de modelo sin medirlo.
- Ruteo: modelo barato primero; si fallan validaciones o la imagen es de baja calidad, modelo fuerte.

### j. Optimización automática de prompts (opcional)

Con ≥ 100 etiquetadas y el harness estable, se puede probar DSPy con el optimizador GEPA (o MIPROv2) usando la métrica del harness. Es un experimento más: entra solo si mejora `dev` y no empeora `test`.

### k. Fine-tuning (último escalón)

Solo si se cumplen **todas**:
- Las palancas a–i ya se probaron y la curva se amesetó por debajo de la meta.
- Hay ≥ 200–300 facturas etiquetadas limpias (idealmente más) y el schema está estable.
- El volumen o el costo por factura lo justifican, o hace falta correr local por privacidad.

Opción típica: LoRA sobre un modelo de visión abierto chico (familia Qwen-VL) auto-hospedado. Costo real: datos, entrenamiento, servidor, y re-entrenar cada vez que cambia el schema o el modelo base. Planteáselo a ${user_config.usuario} como decisión, con números de la eval, antes de hacer nada.

## 6. Ciclo de iteración

```
elegir la categoría de falla más cara → hipótesis → UN cambio → correr dev
→ comparar con la corrida anterior (por campo y por segmento)
→ ¿mejora más que el ruido y no empeora otro campo crítico?  sí: se queda  /  no: se revierte
→ renglón en experimentos.md
```

- Formato de `experimentos.md`: fecha | run_id | cambio | categoría atacada | métrica antes → después | regresiones | decisión.
- `test` se corre solo en hitos (ej. antes de pasar a producción) para no sobreajustar el prompt a `dev`.
- Si un cambio arregla una categoría pero rompe otra, se prueba acotarlo (regla por tipo de comprobante o por proveedor) antes de descartarlo.
- Los cambios de código de cada experimento se planifican con el flujo del director (modo B: una parte por palanca, en secuencia). El análisis de errores y la decisión los hacés vos.

## 7. Bucle de producción

Parte de código para OpenCode:
- Registrar cada extracción en producción: imagen (en almacenamiento privado), salida, versión del pipeline, señales de confianza.
- Registrar cada corrección humana como diff campo por campo.
- Las facturas corregidas pasan al set de oro (`fuente_verdad = correccion_humana`) y a la memoria por proveedor; las aprobadas sin cambios, con verificación de QR o Mis Comprobantes, también.
- **Gate de regresión:** cualquier cambio de prompt, schema, preprocesado o modelo corre el harness sobre `dev` antes de mergearse; si baja un campo crítico más que el ruido, no entra.
- Métrica de producción a seguir: % de campos corregidos por los usuarios, por campo y por proveedor.

## Privacidad y datos

- Las fotos nunca se commitean (`.gitignore`) y no salen del almacenamiento del proyecto salvo hacia el proveedor de IA.
- Si se usa OpenRouter: `data_collection = deny` y proveedores con `only`, en la cuenta (ver `director/references/entorno.md`), y la plantilla de permisos de `templates/` en el proyecto. No subir facturas reales a herramientas de terceros sin acuerdo de ${user_config.usuario}.
- Los logs del harness guardan ids y resultados, no copias de las imágenes.

## 8. Cierre

Respondé con:

| Campo | Línea de base | Actual | Meta | Cambios que lo movieron |
|---|---|---|---|---|

Y debajo: % de facturas 100 % correctas (campos críticos), % a revisión humana, costo y latencia por factura, top 3 categorías de falla que quedan, y la decisión pendiente siguiente (más datos, otro modelo, revisión humana, o evaluar fine-tuning). No borres corridas ni etiquetas.