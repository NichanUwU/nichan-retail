/**
 * Shared TypeScript contracts for the NichanRetail monorepo.
 * All packages must import and adhere to these exact interfaces.
 */

export interface NormalizedProduct {
  /** Clean SKU or auto-generated ID (e.g. "PROD-001"). */
  id: string;
  /** Capitalized product name with extra whitespace trimmed. */
  name: string;
  /** Normalized category (default: "General"). */
  category: string;
  /** Unit cost >= 0 (0 if unspecified). */
  costPrice: number;
  /** Sale price > 0. */
  salePrice: number;
  /** Integer stock quantity >= 0. */
  stock: number;
  /** Low-stock alert threshold (default: 5). */
  minStockAlert: number;
  /** Computed: stock <= minStockAlert. */
  isLowStock: boolean;
  /** Computed: stock > 0. */
  isAvailable: boolean;
  /** Optional product description. */
  description?: string;
  /** Optional product image URL. */
  imageUrl?: string;
}

export interface ValidationIssue {
  /** Original row number (1-indexed relative to data rows). */
  row: number;
  /** Affected column/field name (e.g. "salePrice", "name"). */
  field: string;
  /** Original raw/corrupted value. */
  rawValue: unknown;
  /** 'error' discards the row; 'warning' applies a fallback value. */
  severity: 'error' | 'warning';
  /** Clear explanation in Spanish for the end user. */
  message: string;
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
  /** ISO date string YYYY-MM-DD. */
  date: string;
  productId: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  paymentMethod: 'efectivo' | 'tarjeta' | 'transferencia' | 'otro';
}
