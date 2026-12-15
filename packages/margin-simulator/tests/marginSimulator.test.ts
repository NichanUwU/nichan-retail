import { describe, expect, it } from 'vitest';
import type { NormalizedProduct } from '@nichan-retail/shared-types';
import { simulateMargins } from '../src/index.js';

const SAMPLE_PRODUCTS: NormalizedProduct[] = [
  {
    id: 'PROD-001',
    name: 'Camisa Polo',
    category: 'Ropa',
    costPrice: 100,
    salePrice: 200,
    stock: 10,
    minStockAlert: 5,
    isLowStock: false,
    isAvailable: true,
  },
  {
    id: 'PROD-002',
    name: 'Audífonos Pro',
    category: 'Electrónica',
    costPrice: 400,
    salePrice: 500,
    stock: 4,
    minStockAlert: 5,
    isLowStock: true,
    isAvailable: true,
  },
];

describe('simulateMargins', () => {
  it('computes base scenario accurately with 0% changes', () => {
    const result = simulateMargins(SAMPLE_PRODUCTS, {
      discountPercent: 0,
      costIncreasePercent: 0,
      gatewayFeePercent: 0,
      minMarginThreshold: 25,
    });

    expect(result.items).toHaveLength(2);
    expect(result.items[0]).toMatchObject({
      productId: 'PROD-001',
      simulatedCost: 100,
      simulatedPrice: 200,
      gatewayFeeAmount: 0,
      netProfit: 100,
      netMarginPercent: 50,
      isBelowMinMargin: false,
      isNegativeProfit: false,
      discountApplied: false,
    });
    expect(result.items[1]).toMatchObject({
      productId: 'PROD-002',
      netProfit: 100,
      netMarginPercent: 20,
      isBelowMinMargin: true,
      isNegativeProfit: false,
    });
    expect(result.summary).toEqual({
      totalProjectedProfit: 1400, // (100 * 10) + (100 * 4)
      averageNetMarginPercent: 35,
      belowMinMarginCount: 1,
      negativeProfitCount: 0,
      totalProductsAnalyzed: 2,
    });
  });

  it('detects negative profit and below-threshold alerts on aggressive discounts', () => {
    const result = simulateMargins(SAMPLE_PRODUCTS, {
      discountPercent: 50,
      costIncreasePercent: 10,
      gatewayFeePercent: 4,
      minMarginThreshold: 15,
    });

    // PROD-001: cost=110, price=100, fee=4 => profit=-14
    expect(result.items[0]).toMatchObject({
      simulatedCost: 110,
      simulatedPrice: 100,
      gatewayFeeAmount: 4,
      netProfit: -14,
      netMarginPercent: -14,
      isBelowMinMargin: true,
      isNegativeProfit: true,
    });
    expect(result.summary.belowMinMarginCount).toBe(2);
    expect(result.summary.negativeProfitCount).toBe(2);
    expect(result.summary.totalProjectedProfit).toBeLessThan(0);
  });

  it('applies discount only to targetCategory when specified', () => {
    const result = simulateMargins(SAMPLE_PRODUCTS, {
      discountPercent: 20,
      costIncreasePercent: 0,
      gatewayFeePercent: 0,
      minMarginThreshold: 15,
      targetCategory: 'ropa',
    });

    expect(result.items[0]?.simulatedPrice).toBe(160);
    expect(result.items[0]?.discountApplied).toBe(true);
    expect(result.items[1]?.simulatedPrice).toBe(500);
    expect(result.items[1]?.discountApplied).toBe(false);
  });

  it('calculates gateway fees and handles empty product lists', () => {
    const emptyResult = simulateMargins([], {
      discountPercent: 10,
      costIncreasePercent: 5,
      gatewayFeePercent: 3.5,
      minMarginThreshold: 15,
    });

    expect(emptyResult.items).toEqual([]);
    expect(emptyResult.summary).toEqual({
      totalProjectedProfit: 0,
      averageNetMarginPercent: 0,
      belowMinMarginCount: 0,
      negativeProfitCount: 0,
      totalProductsAnalyzed: 0,
    });
  });
});
