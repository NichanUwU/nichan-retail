import { describe, expect, it } from 'vitest';
import type { NormalizedProduct } from '@nichan-retail/shared-types';
import {
  generateClosingSummaryText,
  generateSalesReport,
  normalizeSales,
} from '../src/index.js';

const INVENTORY: NormalizedProduct[] = [
  {
    id: 'CAM-001',
    name: 'Camisa Polo Azul',
    category: 'Ropa',
    costPrice: 140,
    salePrice: 300,
    stock: 15,
    minStockAlert: 5,
    isLowStock: false,
    isAvailable: true,
  },
  {
    id: 'TEN-002',
    name: 'Tenis Blancos',
    category: 'Calzado',
    costPrice: 400,
    salePrice: 900,
    stock: 5,
    minStockAlert: 5,
    isLowStock: true,
    isAvailable: true,
  },
  {
    id: 'GOR-003',
    name: 'Gorra Negra',
    category: 'Accesorios',
    costPrice: 60,
    salePrice: 150,
    stock: 8,
    minStockAlert: 5,
    isLowStock: false,
    isAvailable: true,
  },
];

describe('normalizeSales', () => {
  it('normalizes flexible Spanish and English sales columns and payment methods', () => {
    const sales = normalizeSales([
      {
        Ticket: 'T-001',
        Fecha: '15/12/2026',
        SKU: 'CAM-001',
        Producto: 'Camisa Polo Azul',
        Cantidad: '2',
        Precio: '$300.00',
        Metodo_Pago: 'Efectivo',
      },
      {
        saleId: 'T-002',
        date: '2026-12-15',
        productId: 'TEN-002',
        productName: 'Tenis Blancos',
        quantity: 1,
        total: '$900.00',
        paymentMethod: 'Tarjeta de crédito',
      },
      {
        producto: 'Producto Sin Precio',
        cantidad: 1,
      },
    ]);

    expect(sales).toHaveLength(2);
    expect(sales[0]).toEqual({
      saleId: 'T-001',
      date: '2026-12-15',
      productId: 'CAM-001',
      productName: 'Camisa Polo Azul',
      quantity: 2,
      unitPrice: 300,
      totalAmount: 600,
      paymentMethod: 'efectivo',
    });
    expect(sales[1]?.paymentMethod).toBe('tarjeta');
    expect(sales[1]?.unitPrice).toBe(900);
  });
});

describe('generateSalesReport', () => {
  it('computes KPIs, payment breakdown, top products, and stagnant inventory', () => {
    const sales = normalizeSales([
      {
        ticket: 'T-01',
        sku: 'CAM-001',
        producto: 'Camisa Polo Azul',
        cantidad: 2,
        total: 600,
        pago: 'efectivo',
      },
      {
        ticket: 'T-02',
        sku: 'TEN-002',
        producto: 'Tenis Blancos',
        cantidad: 1,
        total: 900,
        pago: 'transferencia SPEI',
      },
    ]);

    const report = generateSalesReport(sales, INVENTORY);

    expect(report.totalRevenue).toBe(1500);
    expect(report.totalUnitsSold).toBe(3);
    expect(report.transactionCount).toBe(2);
    expect(report.averageTicket).toBe(750);
    // Cost: 2*140 + 1*400 = 680; Profit: 1500 - 680 = 820
    expect(report.estimatedCost).toBe(680);
    expect(report.estimatedNetProfit).toBe(820);
    expect(report.hasInventoryCostData).toBe(true);

    expect(report.paymentBreakdown).toEqual([
      { method: 'efectivo', amount: 600, percentage: 40, count: 1 },
      { method: 'tarjeta', amount: 0, percentage: 0, count: 0 },
      { method: 'transferencia', amount: 900, percentage: 60, count: 1 },
      { method: 'otro', amount: 0, percentage: 0, count: 0 },
    ]);

    expect(report.topProducts[0]?.productId).toBe('TEN-002');
    expect(report.topProducts[1]?.productId).toBe('CAM-001');
    expect(report.stagnantProducts.map((p) => p.id)).toEqual(['GOR-003']);
  });
});

describe('generateClosingSummaryText', () => {
  it('formats a Spanish WhatsApp cash-closing summary', () => {
    const sales = normalizeSales([
      {
        ticket: 'T-01',
        sku: 'CAM-001',
        producto: 'Camisa Polo Azul',
        cantidad: 2,
        total: 600,
        pago: 'efectivo',
      },
    ]);
    const report = generateSalesReport(sales, INVENTORY);
    const summary = generateClosingSummaryText(report, 'Boutique Nichan');

    expect(summary).toContain('📊 *Cierre de Caja — Boutique Nichan*');
    expect(summary).toContain('$600.00');
    expect(summary).toContain('💵 Efectivo: $600.00 (100%)');
    expect(summary).toContain('1. Camisa Polo Azul — 2 u.');
    expect(summary).toContain('⚠️ *Productos con stock sin rotación:* 2 producto(s)');
  });
});
