import type { NormalizedProduct, NormalizedSale } from '@nichan-retail/shared-types';

export type PaymentMethod = NormalizedSale['paymentMethod'];

export interface PaymentBreakdownItem {
  method: PaymentMethod;
  amount: number;
  percentage: number;
  count: number;
}

export interface TopProductItem {
  productId: string;
  productName: string;
  unitsSold: number;
  revenue: number;
  estimatedProfit: number;
}

export interface SalesReportResult {
  totalRevenue: number;
  totalUnitsSold: number;
  transactionCount: number;
  averageTicket: number;
  estimatedCost: number;
  estimatedNetProfit: number;
  hasInventoryCostData: boolean;
  paymentBreakdown: PaymentBreakdownItem[];
  topProducts: TopProductItem[];
  stagnantProducts: NormalizedProduct[];
}

type SaleField =
  | 'saleId'
  | 'date'
  | 'productId'
  | 'productName'
  | 'quantity'
  | 'unitPrice'
  | 'totalAmount'
  | 'paymentMethod';

const SALE_COLUMN_ALIASES: Record<string, SaleField> = {
  saleid: 'saleId',
  id: 'saleId',
  ticket: 'saleId',
  folio: 'saleId',
  venta: 'saleId',

  date: 'date',
  fecha: 'date',
  dia: 'date',

  productid: 'productId',
  sku: 'productId',
  codigo: 'productId',
  idproducto: 'productId',

  productname: 'productName',
  producto: 'productName',
  nombre: 'productName',
  articulo: 'productName',
  descripcion: 'productName',

  quantity: 'quantity',
  cantidad: 'quantity',
  unidades: 'quantity',
  qty: 'quantity',

  unitprice: 'unitPrice',
  preciounitario: 'unitPrice',
  precio: 'unitPrice',
  pvp: 'unitPrice',

  totalamount: 'totalAmount',
  total: 'totalAmount',
  monto: 'totalAmount',
  importe: 'totalAmount',

  paymentmethod: 'paymentMethod',
  metodopago: 'paymentMethod',
  formapago: 'paymentMethod',
  pago: 'paymentMethod',
  metodo: 'paymentMethod',
};

const PAYMENT_METHODS: PaymentMethod[] = ['efectivo', 'tarjeta', 'transferencia', 'otro'];

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function normalizeHeaderKey(key: string): string {
  return key
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '')
    .trim();
}

function normalizeText(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  return String(value).trim().replace(/\s+/g, ' ');
}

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

function normalizeDate(value: unknown): string {
  const raw = normalizeText(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  const slashMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (slashMatch) {
    const day = (slashMatch[1] ?? '').padStart(2, '0');
    const month = (slashMatch[2] ?? '').padStart(2, '0');
    const year = slashMatch[3] ?? '';
    return `${year}-${month}-${day}`;
  }
  const parsedDate = raw ? new Date(raw) : new Date();
  if (!Number.isNaN(parsedDate.getTime())) {
    return parsedDate.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function normalizePaymentMethod(value: unknown): PaymentMethod {
  const raw = normalizeText(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (raw.includes('efectivo') || raw.includes('cash') || raw === 'ef') {
    return 'efectivo';
  }
  if (
    raw.includes('tarjeta') ||
    raw.includes('card') ||
    raw.includes('credito') ||
    raw.includes('debito') ||
    raw.includes('tpv')
  ) {
    return 'tarjeta';
  }
  if (
    raw.includes('transfer') ||
    raw.includes('spei') ||
    raw.includes('deposito')
  ) {
    return 'transferencia';
  }
  return 'otro';
}

function mapRawSaleRow(rawRow: Record<string, unknown>): Partial<Record<SaleField, unknown>> {
  const mapped: Partial<Record<SaleField, unknown>> = {};
  for (const [rawKey, value] of Object.entries(rawRow)) {
    const normalizedKey = normalizeHeaderKey(rawKey);
    const field = SALE_COLUMN_ALIASES[normalizedKey];
    if (field && mapped[field] === undefined) {
      mapped[field] = value;
    }
  }
  return mapped;
}

/**
 * Normalizes raw sales rows (from CSV/Excel) into clean NormalizedSale records.
 */
export function normalizeSales(rawRows: Record<string, unknown>[]): NormalizedSale[] {
  const normalized: NormalizedSale[] = [];
  let counter = 0;

  for (const rawRow of rawRows) {
    if (!rawRow || typeof rawRow !== 'object') {
      continue;
    }

    const mapped = mapRawSaleRow(rawRow);
    const productName = normalizeText(mapped.productName);
    const productId = normalizeText(mapped.productId);

    if (!productName && !productId) {
      continue;
    }

    const parsedQty = parseNumericValue(mapped.quantity);
    const quantity = parsedQty === null ? 1 : Math.floor(parsedQty);
    if (quantity <= 0) {
      continue;
    }

    const parsedUnitPrice = parseNumericValue(mapped.unitPrice);
    const parsedTotal = parseNumericValue(mapped.totalAmount);

    let unitPrice = 0;
    let totalAmount = 0;

    if (parsedTotal !== null && parsedTotal > 0) {
      totalAmount = round2(parsedTotal);
      unitPrice =
        parsedUnitPrice !== null && parsedUnitPrice > 0
          ? round2(parsedUnitPrice)
          : round2(totalAmount / quantity);
    } else if (parsedUnitPrice !== null && parsedUnitPrice > 0) {
      unitPrice = round2(parsedUnitPrice);
      totalAmount = round2(unitPrice * quantity);
    } else {
      continue;
    }

    counter += 1;
    const saleId = normalizeText(mapped.saleId) || `VTA-${String(counter).padStart(3, '0')}`;

    normalized.push({
      saleId,
      date: normalizeDate(mapped.date),
      productId: productId || `SKU-${String(counter).padStart(3, '0')}`,
      productName: productName || productId,
      quantity,
      unitPrice,
      totalAmount,
      paymentMethod: normalizePaymentMethod(mapped.paymentMethod),
    });
  }

  return normalized;
}

/**
 * Generates a comprehensive sales and cash-closing report, optionally cross-referencing
 * an inventory list to compute estimated net profit and stagnant products.
 */
export function generateSalesReport(
  sales: NormalizedSale[],
  inventory?: NormalizedProduct[],
): SalesReportResult {
  const inventoryById = new Map<string, NormalizedProduct>();
  const inventoryByName = new Map<string, NormalizedProduct>();

  if (inventory) {
    for (const product of inventory) {
      inventoryById.set(product.id.toLowerCase(), product);
      inventoryByName.set(product.name.toLowerCase(), product);
    }
  }

  let totalRevenue = 0;
  let totalUnitsSold = 0;
  let estimatedCost = 0;
  let hasInventoryCostData = false;
  const distinctTickets = new Set<string>();

  const paymentTotals: Record<PaymentMethod, { amount: number; count: number }> = {
    efectivo: { amount: 0, count: 0 },
    tarjeta: { amount: 0, count: 0 },
    transferencia: { amount: 0, count: 0 },
    otro: { amount: 0, count: 0 },
  };

  const productAggregates = new Map<
    string,
    {
      productId: string;
      productName: string;
      unitsSold: number;
      revenue: number;
      estimatedCost: number;
    }
  >();

  const soldProductKeys = new Set<string>();

  for (const sale of sales) {
    totalRevenue += sale.totalAmount;
    totalUnitsSold += sale.quantity;
    distinctTickets.add(sale.saleId);

    const paymentBucket = paymentTotals[sale.paymentMethod];
    paymentBucket.amount += sale.totalAmount;
    paymentBucket.count += 1;

    const matchedProduct =
      inventoryById.get(sale.productId.toLowerCase()) ??
      inventoryByName.get(sale.productName.toLowerCase());

    if (matchedProduct) {
      soldProductKeys.add(matchedProduct.id.toLowerCase());
      soldProductKeys.add(matchedProduct.name.toLowerCase());
    } else {
      soldProductKeys.add(sale.productId.toLowerCase());
      soldProductKeys.add(sale.productName.toLowerCase());
    }

    const lineCost = matchedProduct ? matchedProduct.costPrice * sale.quantity : 0;
    if (matchedProduct && matchedProduct.costPrice > 0) {
      hasInventoryCostData = true;
    }
    estimatedCost += lineCost;

    const aggKey = matchedProduct
      ? matchedProduct.id.toLowerCase()
      : `${sale.productId.toLowerCase()}::${sale.productName.toLowerCase()}`;
    const existing = productAggregates.get(aggKey);
    if (existing) {
      existing.unitsSold += sale.quantity;
      existing.revenue += sale.totalAmount;
      existing.estimatedCost += lineCost;
    } else {
      productAggregates.set(aggKey, {
        productId: matchedProduct?.id ?? sale.productId,
        productName: matchedProduct?.name ?? sale.productName,
        unitsSold: sale.quantity,
        revenue: sale.totalAmount,
        estimatedCost: lineCost,
      });
    }
  }

  totalRevenue = round2(totalRevenue);
  estimatedCost = round2(estimatedCost);
  const estimatedNetProfit = round2(totalRevenue - estimatedCost);
  const transactionCount = distinctTickets.size;
  const averageTicket = transactionCount > 0 ? round2(totalRevenue / transactionCount) : 0;

  const paymentBreakdown: PaymentBreakdownItem[] = PAYMENT_METHODS.map((method) => {
    const bucket = paymentTotals[method];
    const amount = round2(bucket.amount);
    const percentage = totalRevenue > 0 ? round2((amount / totalRevenue) * 100) : 0;
    return {
      method,
      amount,
      percentage,
      count: bucket.count,
    };
  });

  const topProducts: TopProductItem[] = Array.from(productAggregates.values())
    .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
    .slice(0, 5)
    .map((item) => ({
      productId: item.productId,
      productName: item.productName,
      unitsSold: item.unitsSold,
      revenue: round2(item.revenue),
      estimatedProfit: round2(item.revenue - item.estimatedCost),
    }));

  const stagnantProducts: NormalizedProduct[] = inventory
    ? inventory.filter(
        (product) =>
          product.stock > 0 &&
          !soldProductKeys.has(product.id.toLowerCase()) &&
          !soldProductKeys.has(product.name.toLowerCase()),
      )
    : [];

  return {
    totalRevenue,
    totalUnitsSold,
    transactionCount,
    averageTicket,
    estimatedCost,
    estimatedNetProfit,
    hasInventoryCostData,
    paymentBreakdown,
    topProducts,
    stagnantProducts,
  };
}

function formatMoney(amount: number): string {
  return `$${new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  efectivo: '💵 Efectivo',
  tarjeta: '💳 Tarjeta',
  transferencia: '🏦 Transferencia',
  otro: '🧾 Otros',
};

/**
 * Generates an executive cash-closing summary in Spanish ready to copy and send via WhatsApp.
 */
export function generateClosingSummaryText(
  report: SalesReportResult,
  businessName = 'Mi Negocio',
): string {
  const name = businessName.trim() || 'Mi Negocio';
  const lines: string[] = [
    `📊 *Cierre de Caja — ${name}*`,
    `💰 *Ingresos totales:* ${formatMoney(report.totalRevenue)}`,
    `🧾 *Tickets / Operaciones:* ${report.transactionCount}`,
    `🎟️ *Ticket promedio:* ${formatMoney(report.averageTicket)}`,
    `📦 *Unidades vendidas:* ${report.totalUnitsSold}`,
  ];

  if (report.hasInventoryCostData) {
    lines.push(`📈 *Ganancia neta estimada:* ${formatMoney(report.estimatedNetProfit)}`);
  }

  lines.push('\n*Desglose por método de pago:*');
  for (const item of report.paymentBreakdown) {
    if (item.amount > 0 || item.method !== 'otro') {
      lines.push(
        `• ${PAYMENT_LABELS[item.method]}: ${formatMoney(item.amount)} (${item.percentage}%)`,
      );
    }
  }

  if (report.topProducts.length > 0) {
    lines.push('\n🏆 *Top productos más vendidos:*');
    report.topProducts.forEach((prod, index) => {
      lines.push(
        `${index + 1}. ${prod.productName} — ${prod.unitsSold} u. (${formatMoney(prod.revenue)})`,
      );
    });
  }

  if (report.stagnantProducts.length > 0) {
    lines.push(
      `\n⚠️ *Productos con stock sin rotación:* ${report.stagnantProducts.length} producto(s)`,
    );
  }

  return lines.join('\n');
}
