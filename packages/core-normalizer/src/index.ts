import type {
  NormalizationResult,
  NormalizedProduct,
  ValidationIssue,
} from '@nichan-retail/shared-types';

type CanonicalField =
  | 'id'
  | 'name'
  | 'category'
  | 'costPrice'
  | 'salePrice'
  | 'stock'
  | 'minStockAlert'
  | 'description'
  | 'imageUrl';

const COLUMN_ALIASES: Record<string, CanonicalField> = {
  id: 'id',
  sku: 'id',
  codigo: 'id',
  cod: 'id',

  nombre: 'name',
  producto: 'name',
  name: 'name',
  articulo: 'name',
  titulo: 'name',

  categoria: 'category',
  category: 'category',
  rubro: 'category',
  linea: 'category',
  departamento: 'category',

  costo: 'costPrice',
  cost: 'costPrice',
  costprice: 'costPrice',
  preciocompra: 'costPrice',
  costounitario: 'costPrice',

  precio: 'salePrice',
  price: 'salePrice',
  saleprice: 'salePrice',
  precioventa: 'salePrice',
  pvp: 'salePrice',

  stock: 'stock',
  cantidad: 'stock',
  existencias: 'stock',
  quantity: 'stock',
  qty: 'stock',
  inventario: 'stock',

  minstockalert: 'minStockAlert',
  stockminimo: 'minStockAlert',
  alertastock: 'minStockAlert',
  minstock: 'minStockAlert',

  descripcion: 'description',
  description: 'description',
  detalle: 'description',
  detalles: 'description',

  imageurl: 'imageUrl',
  imagen: 'imageUrl',
  image: 'imageUrl',
  urlimagen: 'imageUrl',
  foto: 'imageUrl',
};

const DEFAULT_CATEGORY = 'General';
const DEFAULT_MIN_STOCK_ALERT = 5;

/**
 * Normalizes a header key by stripping accents, lowercasing,
 * and removing spaces, underscores, and hyphens.
 */
function normalizeHeaderKey(key: string): string {
  return key
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
    .trim();
}

/**
 * Extracts canonical field values from a raw row object using flexible header aliases.
 */
function mapRawRow(rawRow: Record<string, unknown>): Partial<Record<CanonicalField, unknown>> {
  const mapped: Partial<Record<CanonicalField, unknown>> = {};

  for (const [rawKey, value] of Object.entries(rawRow)) {
    const normalizedKey = normalizeHeaderKey(rawKey);
    const canonicalField = COLUMN_ALIASES[normalizedKey];
    if (canonicalField && mapped[canonicalField] === undefined) {
      mapped[canonicalField] = value;
    }
  }

  return mapped;
}

/**
 * Trims and collapses internal whitespace of an unknown value into a string.
 */
function normalizeText(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value).trim().replace(/\s+/g, ' ');
}

/**
 * Capitalizes the first letter of each word in a normalized string.
 */
function capitalizeWords(text: string): string {
  if (!text) {
    return '';
  }
  return text
    .split(' ')
    .map((word) => (word.length > 0 ? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase() : ''))
    .join(' ');
}

/**
 * Parses a numeric value after removing '$', ',', and whitespace.
 * Returns null if the value is missing or not a valid finite number.
 */
function parseNumericValue(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  const cleaned = String(value).replace(/[$,\s]/g, '');
  if (!cleaned || !/^-?\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Generates a unique product ID in the format PROD-001, PROD-002, etc.
 */
function generateNextId(counter: { value: number }, seenIds: Set<string>): string {
  while (true) {
    counter.value += 1;
    const candidate = `PROD-${String(counter.value).padStart(3, '0')}`;
    if (!seenIds.has(candidate.toLowerCase())) {
      return candidate;
    }
  }
}

/**
 * Normalizes, validates, and deduplicates raw inventory rows into clean NormalizedProduct items.
 */
export function normalizeInventory(rawRows: Record<string, unknown>[]): NormalizationResult {
  const validProducts: NormalizedProduct[] = [];
  const issues: ValidationIssue[] = [];
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const idCounter = { value: 0 };

  for (let index = 0; index < rawRows.length; index += 1) {
    const rawRow = rawRows[index];
    const rowNumber = index + 1;

    if (!rawRow || typeof rawRow !== 'object') {
      issues.push({
        row: rowNumber,
        field: 'row',
        rawValue: rawRow,
        severity: 'error',
        message: 'La fila no tiene un formato válido y fue descartada.',
      });
      continue;
    }

    const mapped = mapRawRow(rawRow);
    let hasBlockingError = false;

    // 1. Validate required name
    const rawName = mapped.name;
    const cleanedName = capitalizeWords(normalizeText(rawName));
    if (!cleanedName) {
      issues.push({
        row: rowNumber,
        field: 'name',
        rawValue: rawName,
        severity: 'error',
        message: 'El nombre del producto es obligatorio; la fila fue descartada.',
      });
      hasBlockingError = true;
    }

    // 2. Validate required salePrice > 0
    const rawSalePrice = mapped.salePrice;
    const parsedSalePrice = parseNumericValue(rawSalePrice);
    if (parsedSalePrice === null || parsedSalePrice <= 0) {
      issues.push({
        row: rowNumber,
        field: 'salePrice',
        rawValue: rawSalePrice,
        severity: 'error',
        message: 'El precio de venta debe ser un número mayor a 0; la fila fue descartada.',
      });
      hasBlockingError = true;
    }

    if (hasBlockingError || parsedSalePrice === null) {
      continue;
    }

    // 3. Resolve ID (auto-generate if missing)
    const rawIdText = normalizeText(mapped.id);
    const id = rawIdText || generateNextId(idCounter, seenIds);

    // 4. Deduplicate by ID or normalized name
    if (seenIds.has(id.toLowerCase())) {
      issues.push({
        row: rowNumber,
        field: 'id',
        rawValue: mapped.id ?? id,
        severity: 'warning',
        message: `Producto duplicado: el ID "${id}" ya existe. Se conservó el primer registro.`,
      });
      continue;
    }

    if (seenNames.has(cleanedName.toLowerCase())) {
      issues.push({
        row: rowNumber,
        field: 'name',
        rawValue: rawName,
        severity: 'warning',
        message: `Producto duplicado: el nombre "${cleanedName}" ya existe. Se conservó el primer registro.`,
      });
      continue;
    }

    // 5. Normalize optional category
    const categoryText = capitalizeWords(normalizeText(mapped.category));
    const category = categoryText || DEFAULT_CATEGORY;

    // 6. Validate costPrice (warning + fallback to 0 if missing or invalid)
    const rawCostPrice = mapped.costPrice;
    const parsedCostPrice = parseNumericValue(rawCostPrice);
    let costPrice = 0;
    if (parsedCostPrice === null || parsedCostPrice < 0) {
      issues.push({
        row: rowNumber,
        field: 'costPrice',
        rawValue: rawCostPrice,
        severity: 'warning',
        message: 'El costo unitario falta o es inválido; se asignó 0 por defecto.',
      });
    } else {
      costPrice = parsedCostPrice;
    }

    // 7. Validate stock (integer >= 0; warning + fallback to 0 if missing or negative)
    const rawStock = mapped.stock;
    const parsedStock = parseNumericValue(rawStock);
    let stock = 0;
    if (parsedStock === null || parsedStock < 0) {
      issues.push({
        row: rowNumber,
        field: 'stock',
        rawValue: rawStock,
        severity: 'warning',
        message: 'El stock falta o es negativo/inválido; se asignó 0 por defecto.',
      });
    } else if (!Number.isInteger(parsedStock)) {
      stock = Math.floor(parsedStock);
      issues.push({
        row: rowNumber,
        field: 'stock',
        rawValue: rawStock,
        severity: 'warning',
        message: `El stock contenía decimales; se truncó al entero ${stock}.`,
      });
    } else {
      stock = parsedStock;
    }

    // 8. Validate minStockAlert (optional, default 5)
    let minStockAlert = DEFAULT_MIN_STOCK_ALERT;
    if (mapped.minStockAlert !== undefined && normalizeText(mapped.minStockAlert) !== '') {
      const parsedMinAlert = parseNumericValue(mapped.minStockAlert);
      if (parsedMinAlert === null || parsedMinAlert < 0) {
        issues.push({
          row: rowNumber,
          field: 'minStockAlert',
          rawValue: mapped.minStockAlert,
          severity: 'warning',
          message: `El umbral mínimo de stock es inválido; se usó ${DEFAULT_MIN_STOCK_ALERT} por defecto.`,
        });
      } else {
        minStockAlert = Math.floor(parsedMinAlert);
      }
    }

    // 9. Optional text fields
    const description = normalizeText(mapped.description) || undefined;
    const imageUrl = normalizeText(mapped.imageUrl) || undefined;

    seenIds.add(id.toLowerCase());
    seenNames.add(cleanedName.toLowerCase());

    const product: NormalizedProduct = {
      id,
      name: cleanedName,
      category,
      costPrice,
      salePrice: parsedSalePrice,
      stock,
      minStockAlert,
      isLowStock: stock <= minStockAlert,
      isAvailable: stock > 0,
      ...(description !== undefined ? { description } : {}),
      ...(imageUrl !== undefined ? { imageUrl } : {}),
    };

    validProducts.push(product);
  }

  const errorCount = issues.filter((issue) => issue.severity === 'error').length;
  const warningCount = issues.filter((issue) => issue.severity === 'warning').length;
  const lowStockCount = validProducts.filter((product) => product.isLowStock).length;

  return {
    validProducts,
    issues,
    summary: {
      totalRowsProcessed: rawRows.length,
      validCount: validProducts.length,
      errorCount,
      warningCount,
      lowStockCount,
    },
  };
}
