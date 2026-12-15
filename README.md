# NichanRetail

Suite web modular **local-first** de automatización y gestión operativa para pequeños comercios y vendedores por catálogo.

## ¿Qué problema resuelve?

Muchos comercios pequeños gestionan su inventario en hojas de cálculo desordenadas (precios con símbolos, columnas inconsistentes, duplicados) y realizan tareas manuales repetitivas: armar catálogos para WhatsApp, calcular márgenes ante descuentos o comisiones, generar etiquetas QR para tienda física y cuadrar el cierre de caja diario.

**NichanRetail** unifica estas 5 herramientas en una aplicación web instalable (PWA) que procesa todo **100% en el navegador del usuario**, sin backend ni base de datos externa, garantizando privacidad total, velocidad instantánea y funcionamiento offline.

---

## Arquitectura del Monorepo

El proyecto está organizado como un monorepo con `pnpm` workspaces y TypeScript estricto (`strict: true`, `noUncheckedIndexedAccess: true`):

```text
nichan-retail/
├── packages/
│   ├── shared-types/       # Contratos TypeScript compartidos (NormalizedProduct, NormalizedSale, etc.)
│   ├── core-normalizer/    # Módulo 1: Limpieza, mapeo flexible, deduplicación y auditoría de inventario
│   ├── catalog-generator/  # Módulo 2: Generador de HTML estático autocontenido y texto para WhatsApp
│   ├── margin-simulator/   # Módulo 3: Simulador de descuentos, costos, comisiones y márgenes netos
│   ├── qr-labeler/         # Módulo 4: Generador de etiquetas QR imprimibles (catálogo o WhatsApp)
│   └── sales-reporter/     # Módulo 5: Normalizador de ventas, cierre de caja y rotación de inventario
└── apps/
    └── web-suite/          # Interfaz unificada React 19 + Vite + Tailwind + Zustand (persist) + PWA
```

### Principios clave
- **Paquetes puros y desacoplados:** Los 5 módulos en `packages/*` son librerías TypeScript puras sin dependencias de React, Zustand ni del DOM (`document`/`window`).
- **Dualidad de uso ("A la carta" o "Suite conectada"):** Cada módulo funciona de forma independiente cargando su propio CSV/Excel o consume automáticamente el inventario limpio almacenado en el store global de Zustand.
- **Estrategia Local-First y PWA:** Configurada con `vite-plugin-pwa` (`registerType: 'autoUpdate'`) para precachear todos los assets y persistencia automática en `localStorage` mediante el middleware `persist` de Zustand.

---

## Comandos principales

```bash
# Instalar dependencias en todo el monorepo
corepack pnpm install

# Levantar la aplicación web en modo desarrollo
corepack pnpm dev

# Verificar tipos TypeScript en todos los paquetes y la app
corepack pnpm -r typecheck

# Ejecutar todas las pruebas unitarias (Vitest)
corepack pnpm -r test

# Generar el bundle de producción PWA
corepack pnpm -r build
```
