# Auto-Ajuste Multilínea y Flujo Dinámico en Facturas PDF

Rediseño del motor de maquetación de facturas PDF para que los nombres largos de empresas/clientes y demás campos extensos hagan salto de línea automático dentro de su columna asignada, desplazando dinámicamente hacia abajo los renglones y secciones siguientes sin superponerse con el número de factura ni recortar información.

## User Review & Critical Decisions

> [!IMPORTANT]
> Se han incorporado las preferencias confirmadas para garantizar que ningún texto largo invada la columna adyacente ni sea truncado con puntos suspensivos (`...`).

- **Salto de línea en todos los campos extensos**: Tanto **Cliente / Razón Social**, **Dirección de Entrega**, **Correo Registrado**, **Método de Pago**, **Notas del Pedido** como los **Nombres y Presentaciones de Productos** en la tabla se dividirán automáticamente en múltiples renglones según el ancho real en puntos tipográficos (`pt`) de su columna.
- **Diseño superior en dos columnas con crecimiento vertical sincronizado**: Se mantiene la estructura de dos columnas (**Datos del Cliente y Entrega** a la izquierda y **Detalles del Documento / No. Factura** a la derecha) con un margen de separación seguro (`gutter`), calculando la altura total del bloque según la columna que ocupe más renglones antes de dibujar la tabla de productos.

---

## 1. Overview & Core Concept

- **Qué resuelve**: Actualmente, cuando la razón social o el nombre del negocio es extenso, el texto de la columna izquierda rebasa su límite horizontal e invade la columna derecha donde se ubica el **No. de Factura**, dificultando la lectura.
- **Cómo funciona la mejora**: Se introduce un motor de medición de ancho de texto y división por palabras (`wrapPdfTextByWidth`) junto con un cursor vertical dinámico (`cursorY`) por sección y por fila. Cuando cualquier campo requiere 2 o más renglones, los campos inferiores dentro de esa sección descienden proporcionalmente y el contenedor general ajusta su alto automáticamente.
- **Valor para el usuario**: Facturas 100% legibles, profesionales y completas tanto para clientes B2C como para empresas B2B con razones sociales, direcciones o descripciones de productos largas.

---

## 2. User Experience & Visual Design

- **Flujo Visual del Documento PDF**:
  1. **Encabezado Corporativo (`#059669`)**: Ajusta dinámicamente el correo de facturación y metadatos del encabezado para nunca cruzarse con el bloque derecho de título y número de factura.
  2. **Bloque Superior de Dos Columnas (Auto-Expandible)**:
     - **Columna Izquierda (`250 pt` útiles)**: Muestra *Cliente / Razón Social*, *NIT / Documento*, *Teléfono Móvil*, *Dirección* y *Correo Registrado*. Si la razón social ocupa 2 o 3 renglones, el NIT, teléfono, dirección y correo bajan automáticamente ese mismo número de renglones.
     - **Columna Derecha (`220 pt` útiles)**: Muestra *No. Factura*, *Pedido Origen*, *Fecha de Compra*, *Método de Pago* y *Emisión PDF*, separados por un espacio libre central para impedir colisiones visuales.
     - **Fondo y Borde Adaptativo**: El recuadro gris claro que envuelve ambas columnas se dibuja con la altura exacta resultante (`max(altoColumnaIzquierda, altoColumnaDerecha) + padding`), empujando hacia abajo el inicio de la tabla de productos.
  3. **Tabla de Productos con Filas de Altura Variable**:
     - Cada fila calcula cuántos renglones necesita el nombre/marca del producto y su presentación.
     - La altura de la fila (`rowHeight`) crece dinámicamente según la cantidad de renglones requeridos, manteniendo alineados la cantidad, el valor unitario y el subtotal.
  4. **Bloque de Constancia Electrónica, Notas y Totales**:
     - Las observaciones/notas del pedido y el correo de destino también hacen salto de línea automático sin recortar texto, y si el documento supera el espacio vertical de una hoja A4, el paginador automático continúa en una nueva página conservando encabezados y pie de página.

---

## 3. Key Product Decisions & Trade-Offs

- **Decisión 1: Medición proporcional de caracteres y ajuste por palabras (`Word-Wrapping`)**
  - *Enfoque elegido*: Calcular el ancho estimado en puntos (`pt`) de cada palabra según la fuente activa (`Helvetica`, `Helvetica-Bold` o `Courier`) y el tamaño de fuente, dividiendo en líneas antes de alcanzar el ancho máximo de la columna (e incluyendo corte seguro si una palabra individual sin espacios como un correo muy largo excede el ancho).
  - *Por qué*: Evita tanto el desbordamiento horizontal sobre la columna vecina como el uso de `truncateText(...)` que ocultaba parte de la razón social o dirección.
- **Decisión 2: Pre-cálculo de alturas antes del renderizado de cajas (`Measure-then-Draw`)**
  - *Enfoque elegido*: Primero se calculan las líneas envueltas de cada campo y la altura resultante de cada tarjeta/fila; luego se dibuja el rectángulo contenedor del tamaño exacto y finalmente se imprimen las líneas de texto.
  - *Por qué*: En PDF el fondo debe pintarse antes que el texto para no taparlo; medir primero garantiza que los bordes de las cajas envuelvan perfectamente todos los renglones desplazados.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

```
┌──────────────────────────────────────────────────────────────────────────┐
│                 Motor de Maquetación PDF (invoicePdf.ts)                 │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ 1. Medición y Envoltura de Texto (wrapPdfTextByWidth)                    │
│    • Calcula ancho en pt según fuente (Helvetica / Bold / Courier)       │
│    • Divide cadenas largas en arreglo de renglones [línea 1, línea 2...] │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ 2. Bloque Superior Bicolumna con Flujo Vertical Independiente            │
│    ┌─────────────────────────────────┬─────────────────────────────────┐ │
│    │ Columna Izquierda (maxW: 250pt) │ Columna Derecha (maxW: 220pt)   │ │
│    │ • Cliente/Razón Social (1..N l) │ • No. Factura (1..N l)          │ │
│    │   ↓ desplaza Y_izq              │   ↓ desplaza Y_der              │ │
│    │ • NIT / Teléfono / Dirección    │ • Pedido / Fecha / Método Pago  │ │
│    └─────────────────────────────────┴─────────────────────────────────┘ │
│    • Alto Caja = max(Y_izq, Y_der) + padding                             │
│    • cursorY_tabla = cursorY_caja + Alto Caja + margen                   │
└────────────────────────────────────┬─────────────────────────────────────┘
                                     │
                                     ▼
┌──────────────────────────────────────────────────────────────────────────┐
│ 3. Tabla de Productos y Resumen con Paginación Dinámica A4               │
│    • Alto de cada fila = max(líneasProducto, líneasPresentación) * 12pt  │
│    • Salto automático de página cuando cursorY + altoElemento > límiteY  │
└──────────────────────────────────────────────────────────────────────────┘
```

- **Modelo de Flujo y Paginación**:
  - En lugar de usar un número fijo de productos por página, el generador controla en tiempo real la coordenada `cursorY` acumulada frente al límite inferior útil de la hoja A4 (`pageHeight - 64pt`).
  - Si una fila multilínea o el cuadro de resumen final no caben en el espacio restante de la página actual, se abre automáticamente una nueva página A4 y se repite la cabecera de tabla o se imprime el bloque de totales con total nitidez.
