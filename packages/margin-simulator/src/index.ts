import type { NormalizedProduct } from '@nichan-retail/shared-types';

export interface SimulationParams {
  /** Discount percentage (0 to 100) applied globally or to targetCategory. */
  discountPercent: number;
  /** Projected cost increase percentage (can be positive or negative). */
  costIncreasePercent: number;
  /** Payment gateway / terminal fee percentage (0 to 100). */
  gatewayFeePercent: number;
  /** Minimum acceptable net margin percentage (e.g. 15). */
  minMarginThreshold: number;
  /** Optional category filter for the discount; omits or 'all' applies globally. */
  targetCategory?: string;
}

export interface MarginSimulationItem {
  productId: string;
  productName: string;
  category: string;
  stock: number;
  currentCost: number;
  currentPrice: number;
  currentMarginPercent: number;
  simulatedCost: number;
  simulatedPrice: number;
  gatewayFeeAmount: number;
  netProfit: number;
  netMarginPercent: number;
  isBelowMinMargin: boolean;
  isNegativeProfit: boolean;
  discountApplied: boolean;
}

export interface MarginSimulationResult {
  items: MarginSimulationItem[];
  summary: {
    totalProjectedProfit: number;
    averageNetMarginPercent: number;
    belowMinMarginCount: number;
    negativeProfitCount: number;
    totalProductsAnalyzed: number;
  };
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function clampPercent(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(max, Math.max(min, value));
}

/**
 * Simulates the financial impact of discounts, cost increases, and payment gateway fees
 * across a list of normalized products.
 */
export function simulateMargins(
  products: NormalizedProduct[],
  params: SimulationParams,
): MarginSimulationResult {
  const discountPercent = clampPercent(params.discountPercent, 0, 100);
  const costIncreasePercent = Number.isFinite(params.costIncreasePercent)
    ? Math.max(-100, params.costIncreasePercent)
    : 0;
  const gatewayFeePercent = clampPercent(params.gatewayFeePercent, 0, 100);
  const minMarginThreshold = Number.isFinite(params.minMarginThreshold)
    ? params.minMarginThreshold
    : 0;
  const targetCategory = params.targetCategory?.trim();
  const isGlobalDiscount = !targetCategory || targetCategory.toLowerCase() === 'all';

  const items: MarginSimulationItem[] = products.map((product) => {
    const matchesCategory =
      isGlobalDiscount || product.category.toLowerCase() === targetCategory.toLowerCase();
    const effectiveDiscount = matchesCategory ? discountPercent : 0;
    const discountApplied = effectiveDiscount > 0;

    const currentCost = product.costPrice;
    const currentPrice = product.salePrice;
    const currentMarginPercent =
      currentPrice > 0 ? round2(((currentPrice - currentCost) / currentPrice) * 100) : 0;

    const simulatedCost = round2(currentCost * (1 + costIncreasePercent / 100));
    const simulatedPrice = round2(Math.max(0, currentPrice * (1 - effectiveDiscount / 100)));
    const gatewayFeeAmount = round2(simulatedPrice * (gatewayFeePercent / 100));
    const netProfit = round2(simulatedPrice - simulatedCost - gatewayFeeAmount);

    const netMarginPercent =
      simulatedPrice > 0
        ? round2((netProfit / simulatedPrice) * 100)
        : netProfit < 0
          ? -100
          : 0;

    const isBelowMinMargin = netMarginPercent < minMarginThreshold;
    const isNegativeProfit = netProfit < 0;

    return {
      productId: product.id,
      productName: product.name,
      category: product.category,
      stock: product.stock,
      currentCost,
      currentPrice,
      currentMarginPercent,
      simulatedCost,
      simulatedPrice,
      gatewayFeeAmount,
      netProfit,
      netMarginPercent,
      isBelowMinMargin,
      isNegativeProfit,
      discountApplied,
    };
  });

  const totalProjectedProfit = round2(
    items.reduce((acc, item) => acc + item.netProfit * item.stock, 0),
  );
  const averageNetMarginPercent =
    items.length > 0
      ? round2(items.reduce((acc, item) => acc + item.netMarginPercent, 0) / items.length)
      : 0;
  const belowMinMarginCount = items.filter((item) => item.isBelowMinMargin).length;
  const negativeProfitCount = items.filter((item) => item.isNegativeProfit).length;

  return {
    items,
    summary: {
      totalProjectedProfit,
      averageNetMarginPercent,
      belowMinMarginCount,
      negativeProfitCount,
      totalProductsAnalyzed: items.length,
    },
  };
}
