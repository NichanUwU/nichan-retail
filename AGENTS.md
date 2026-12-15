# AGENTS.md — NichanRetail (Contexto Maestro y Reglas de Desarrollo)

## 1. Identidad del Proyecto y Objetivo
* **Nombre del Proyecto:** NichanRetail (`nichan-retail`)
* **Autor:** Nichan
* **Propósito:** Suite web modular de automatización y gestión operativa para pequeños comercios y vendedores por catálogo.
* **Arquitectura Central (Local-First / Client-Side):** Todo el procesamiento de archivos, limpieza de datos, generación de HTML, simulación financiera y cálculo de reportes ocurre 100% en el navegador del usuario. No existe backend ni base de datos externa; esto garantiza privacidad total y costo cero de infraestructura.
* **Dualidad de Uso ("A la carta" vs. "Suite Conectada"):**
  1. **Modo Independiente:** Cada herramienta funciona de forma autónoma (vía paquete puro en `packages/` y vía ruta directa en la web, ej. `/qr-labeler`), permitiendo subir archivos directamente en ese módulo.
  2. **Modo Suite (Pipeline):** Los datos limpios generados en el Módulo 1 permanecen en el estado global de la aplicación (`Zustand`) para transferirse en un clic a cualquier otro módulo sin volver a subir archivos.

---

## 2. Stack Tecnológico Cerrado
El agente tiene **prohibido** instalar librerías alternativas o cambiar el stack sin autorización explícita:

* **Gestor de Paquetes y Monorepo:** `pnpm` (`pnpm-workspace.yaml`)
* **Lenguaje:** `TypeScript` (`^5.6`, `strict: true`, `noUncheckedIndexedAccess: true`)
* **Frontend (`apps/web-suite`):** `React 19` + `Vite` + `React Router` + `Tailwind CSS`
* **Iconografía:** `lucide-react`
* **Estado Global (`apps/web-suite`):** `Zustand`
* **Utilidades de Procesamiento (Client-Side):**
  * Parsing CSV: `papaparse` (`@types/papaparse`)
  * Parsing Excel: `xlsx`
  * Generación QR: `qrcode` (`@types/qrcode`)
  * PWA / Offline: `vite-plugin-pwa`
* **Testing y Calidad:** `Vitest` (pruebas unitarias)

---

## 3. Estructura de Carpetas del Monorepo
```text
nichan-retail/
├── package.json                  # Scripts raíz: dev, build, test, typecheck
├── pnpm-workspace.yaml           # Workspaces: ["packages/*", "apps/*"]
├── tsconfig.base.json            # Configuración TS compartida
├── AGENTS.md                     # Este archivo de contexto
├── packages/
│   ├── shared-types/             # Contratos e interfaces TypeScript compartidas
│   ├── core-normalizer/          # Módulo 1: Limpieza, validación y auditoría de archivos
│   ├── catalog-generator/        # Módulo 2: Generador de HTML estático y textos WhatsApp
│   ├── margin-simulator/         # Módulo 3: Calculadora de márgenes, descuentos y punto de equilibrio
│   ├── qr-labeler/               # Módulo 4: Generador de etiquetas QR imprimibles
│   └── sales-reporter/           # Módulo 5: Analizador de cierre de caja y rotación
└── apps/
    └── web-suite/                # Aplicación web unificada (UI + PWA + Datos de muestra)
```

---

## 4. Contratos de Datos (`@nichan-retail/shared-types`)
Todos los paquetes deben importar y respetar estas interfaces exactas:

```typescript
export interface NormalizedProduct {
  id: string;                 // SKU o ID autogenerado limpio (ej. "PROD-001")
  name: string;               // Nombre capitalizado y sin espacios extra
  category: string;           // Categoría normalizada (default: "General")
  costPrice: number;          // Costo unitario >= 0 (0 si no se especificó)
  salePrice: number;          // Precio de venta > 0
  stock: number;              // Existencias enteras >= 0
  minStockAlert: number;      // Umbral para alerta de bajo stock (default: 5)
  isLowStock: boolean;        // Calculado: stock <= minStockAlert
  isAvailable: boolean;       // Calculado: stock > 0
  description?: string;       // Descripción opcional
  imageUrl?: string;          // URL de imagen opcional
}

export interface ValidationIssue {
  row: number;                // Número de fila original (1-indexed respecto a los datos)
  field: string;              // Columna afectada (ej. "salePrice", "name")
  rawValue: unknown;          // Valor original corrupto
  severity: 'error' | 'warning'; // 'error' descarta la fila; 'warning' aplica fallback
  message: string;            // Explicación clara en español para el usuario final
}

export interface NormalizationResult {
  validProducts: NormalizedProduct[];
  issues: ValidationIssue[];
  summary: {
    totalRowsProcessed: number;
    validCount: number;
    errorCount: number;
    warningCount: number;
    lowStockCount: number;
  };
}

export interface NormalizedSale {
  saleId: string;
  date: string;               // Formato ISO YYYY-MM-DD
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paymentMethod: 'efectivo' | 'tarjeta' | 'transferencia' | 'otro';
}
```

---

## 5. Especificación Técnica de Cada Paquete

### A. `@nichan-retail/core-normalizer` (Módulo 1)
* **Función principal:** `normalizeInventory(rawRows: Record<string, unknown>[]): NormalizationResult`
* **Mapeo flexible de columnas (insensible a mayúsculas/acentos):**
  * `id` / `sku` / `codigo` -> `id` (si falta, autogenerar `PROD-001`, `PROD-002`...)
  * `nombre` / `producto` / `name` / `articulo` -> `name` (requerido; si falta, emitir `error` y descartar fila)
  * `categoria` / `category` / `rubro` -> `category` (default: `"General"`)
  * `costo` / `cost` / `costprice` / `precio_compra` -> `costPrice` (limpiar `$`, `,` y espacios; si falta o es inválido, `warning` y asignar `0`)
  * `precio` / `price` / `saleprice` / `precio_venta` -> `salePrice` (limpiar `$`, `,` y espacios; debe ser `> 0`; si es `<= 0` o `NaN`, emitir `error` y descartar fila)
  * `stock` / `cantidad` / `existencias` / `quantity` -> `stock` (entero `>= 0`; si falta o es negativo, `warning` y asignar `0`)
* **Deduplicación:** Si dos filas tienen el mismo `id` o el mismo `name` normalizado, conservar la primera y emitir un `warning` en la duplicada.

### B. `@nichan-retail/catalog-generator` (Módulo 2)
* **Funciones principales:**
  * `generateStaticHtml(products: NormalizedProduct[], config: CatalogConfig): string`
    * Genera un único archivo `index.html` autocontenido (sin dependencias externas rotas) con estilos CSS limpios embebidos, diseño responsivo tipo tarjetas, filtro por categorías, barra de búsqueda en vivo y botón de pedido directo por WhatsApp por producto.
  * `generateWhatsAppText(products: NormalizedProduct[], config: CatalogConfig): string`
    * Genera texto plano estructurado con emojis, agrupación por categoría, precios formateados y estado de disponibilidad (`Agotado` si `!isAvailable`).

### C. `@nichan-retail/margin-simulator` (Módulo 3)
* **Función principal:** `simulateMargins(products: NormalizedProduct[], params: SimulationParams): MarginSimulationResult`
* **Lógica:** Aplica variaciones simuladas (`discountPercent`, `costIncreasePercent`, `gatewayFeePercent`) y calcula por producto: `simulatedCost`, `simulatedPrice`, `netProfit`, `netMarginPercent` y `isBelowMinMargin` (alerta si el margen neto cae debajo del `minMarginThreshold` configurado).

### D. `@nichan-retail/qr-labeler` (Módulo 4)
* **Función principal:** `generateQrLabels(products: NormalizedProduct[], config: QrLabelConfig): Promise<QrLabelItem[]>`
* **Lógica:** Construye la URL destino (ya sea URL base + `#product-id` o enlace `https://wa.me/<phone>?text=<encodedMessage>`) y genera el `qrDataUrl` usando la librería `qrcode`.

### E. `@nichan-retail/sales-reporter` (Módulo 5)
* **Función principal:** `generateSalesReport(sales: NormalizedSale[], inventory?: NormalizedProduct[]): SalesReportResult`
* **Lógica:** Calcula ingresos totales, total de unidades vendidas, desglose por `paymentMethod`, ranking Top 5 productos más vendidos, ganancia neta estimada (cruzando `costPrice` si se provee `inventory`) y lista de `stagnantProducts` (productos en inventario con `stock > 0` y `0` ventas).

### F. `apps/web-suite` (Interfaz Unificada)
* **UX Obligatoria:**
  * Página de inicio (`/`) con tarjetas de acceso directo a las 5 herramientas.
  * Cada ruta (`/normalizer`, `/catalog`, `/margins`, `/qr-labels`, `/reports`) debe permitir cargar datos propios (subida de archivo o botón **"Cargar datos de prueba"** con un dataset sucio realista preconfigurado) O consumir automáticamente los `validProducts` almacenados en Zustand desde el Normalizador.
  * Barra superior/banner indicador cuando hay un inventario activo en memoria (*"Inventario activo: X productos listos para usar en cualquier módulo"*).

---

## 6. Reglas Estrictas de Ejecución para el Agente
1. **Idioma del Código vs. UI:** Todo el código fuente (variables, funciones, interfaces, archivos, comentarios técnicos) se escribe en **inglés**. Todos los textos de la interfaz de usuario, mensajes de validación (`ValidationIssue.message`), textos generados para WhatsApp y archivos de ejemplo se escriben en **español**.
2. **Pureza de los Paquetes:** Ningún archivo dentro de `packages/*` puede importar React, Zustand ni manipular el DOM (`document`/`window`). Deben ser librerías TypeScript puras y exportables.
3. **Cero Valores Hardcodeados Innecesarios:** Toda configuración de build y resolución de módulos internos debe usar el protocolo de workspace de pnpm (`"@nichan-retail/shared-types": "workspace:*"`).
4. **Protocolo de Verificación (Definition of Done):** El agente NO puede dar por terminada una tarea hasta ejecutar y verificar que pasen sin errores:
   * `pnpm typecheck` (compilación TypeScript en todo el monorepo)
   * `pnpm test` (ejecución de pruebas unitarias en Vitest)
5. **Orden de Implementación Incremental (No saltar pasos):**
   * **Fase 1:** Inicializar monorepo (`package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`) + `@nichan-retail/shared-types`.
   * **Fase 2:** Implementar `@nichan-retail/core-normalizer` + batería completa de tests unitarios (cubriendo precios con símbolos, filas vacías, duplicados y alertas de stock).
   * **Fase 3:** Crear `apps/web-suite` (Vite + React + Tailwind + React Router + Zustand) con el layout base, dataset de ejemplo descargable/cargable y la UI completa del Módulo 1.
   * **Fase 4:** Implementar `@nichan-retail/catalog-generator` + tests + vista en `web-suite` (con vista previa en vivo, descarga de `index.html` y botón de copiar texto WhatsApp).
   * **Fase 5:** Implementar `@nichan-retail/margin-simulator` + tests + vista en `web-suite`.
   * **Fase 6:** Implementar `@nichan-retail/qr-labeler` + tests + vista en `web-suite` (incluyendo hoja de estilos `@media print`).
   * **Fase 7:** Implementar `@nichan-retail/sales-reporter` + tests + vista en `web-suite` + configuración final de `vite-plugin-pwa` y `README.md` principal.