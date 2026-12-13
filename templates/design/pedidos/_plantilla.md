# Pedido de diseño: <título>

Slug: `<slug>` · Fecha: <AAAA-MM-DD> · Proyecto: <nombre>

## Objetivo
1–3 líneas: qué problema resuelve para el usuario y cómo se nota que quedó bien.

## Cuánto tiempo vale
Cuánto tiempo de trabajo justifica la feature (ej.: "medio día", "dos días"), no cuánto va a llevar. Si el diseño pide más, se achica el diseño.

## Quién la usa y en qué contexto
Rol del usuario, frecuencia, apuro, dispositivo (escritorio Electron, celular, tablet, pantalla táctil), entrada (mouse, teclado, lector de código de barras).

## Pantallas nuevas o afectadas
- <pantalla>: nueva / cambia <qué>.

## Breadboard
Solo palabras, sin dibujo: lugares (pantallas o diálogos), lo que se toca en cada uno (campos, botones, atajos) y a dónde lleva cada acción.

```
Caja
  buscador (F2) · lista de ítems · total · [Cobrar] (F12)
  [Cobrar] → Cobro
Cobro
  medio de pago · paga con · vuelto · [Confirmar] (Enter) · [Volver] (Esc)
  [Confirmar] → Caja (vacía, foco en el buscador)
```

## Datos que se muestran
Cada dato con un ejemplo realista (largo real, formato, valores extremos).

| Dato | Ejemplo | Notas |
|---|---|---|
| | | |

## Acciones del usuario
- <acción>: qué pasa después.

## Reglas de negocio y validaciones
- <regla>: mensaje o comportamiento esperado.

## Estados
- **Vacío:**
- **Cargando:**
- **Error:**
- **Sin permisos:**
- Otros:

## Componentes existentes que convendría reutilizar
- `<Componente>` (`<ruta>`): para qué.

## Fuera de alcance
- 

## Restricciones técnicas
Lo que el diseño no puede cambiar (librerías, tamaños mínimos, datos que no existen, rendimiento).

## Preguntas abiertas para el diseñador
- 
