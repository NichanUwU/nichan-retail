import { describe, expect, it } from 'vitest';
import { normalizeInventory } from '../src/index.js';

describe('normalizeInventory', () => {
  it('normalizes valid products with Spanish and English flexible column names', () => {
    const result = normalizeInventory([
      {
        'Código': 'sku-01',
        'ARTÍCULO': '  camisa   POLO azul ',
        'Categoría': '  ropa  casual ',
        'Precio_Compra': '$120.50',
        'PRECIO VENTA': '$ 250.00',
        'Existencias': '12',
        'Descripción': 'Algodón 100%',
        'Imagen': 'https://example.com/camisa.jpg',
      },
      {
        quantity: 8,
        salePrice: '1,299.99',
        name: 'audífonos bluetooth',
        costPrice: '650',
        category: 'electrónica',
        sku: 'AUD-99',
      },
    ]);

    expect(result.issues).toHaveLength(0);
    expect(result.validProducts).toEqual([
      {
        id: 'sku-01',
        name: 'Camisa Polo Azul',
        category: 'Ropa Casual',
        costPrice: 120.5,
        salePrice: 250,
        stock: 12,
        minStockAlert: 5,
        isLowStock: false,
        isAvailable: true,
        description: 'Algodón 100%',
        imageUrl: 'https://example.com/camisa.jpg',
      },
      {
        id: 'AUD-99',
        name: 'Audífonos Bluetooth',
        category: 'Electrónica',
        costPrice: 650,
        salePrice: 1299.99,
        stock: 8,
        minStockAlert: 5,
        isLowStock: false,
        isAvailable: true,
      },
    ]);
    expect(result.summary).toEqual({
      totalRowsProcessed: 2,
      validCount: 2,
      errorCount: 0,
      warningCount: 0,
      lowStockCount: 0,
    });
  });

  it('auto-generates sequential IDs and avoids collisions with existing PROD-XXX IDs', () => {
    const result = normalizeInventory([
      { id: 'PROD-001', nombre: 'Taza Cerámica', costo: 20, precio: 50, stock: 10 },
      { nombre: 'Termo Acero', costo: 80, precio: 180, stock: 6 },
      { nombre: 'Vaso Vidrio', costo: 15, precio: 40, stock: 20 },
    ]);

    expect(result.validProducts.map((p) => p.id)).toEqual(['PROD-001', 'PROD-002', 'PROD-003']);
    expect(result.issues).toHaveLength(0);
  });

  it('discards empty or corrupt rows with error issues in Spanish', () => {
    const result = normalizeInventory([
      {},
      { nombre: '   ', precio: 100, costo: 50, stock: 5 },
      { nombre: 'Producto Sin Precio', costo: 10, stock: 5 },
      { nombre: 'Precio Cero', precio: 0, costo: 10, stock: 5 },
      { nombre: 'Precio Negativo', precio: '-25.50', costo: 10, stock: 5 },
      { nombre: 'Precio Texto', precio: 'N/A', costo: 10, stock: 5 },
    ]);

    expect(result.validProducts).toHaveLength(0);
    expect(result.summary.totalRowsProcessed).toBe(6);
    expect(result.summary.validCount).toBe(0);
    expect(result.summary.errorCount).toBeGreaterThanOrEqual(6);
    expect(result.issues.every((issue) => issue.severity === 'error')).toBe(true);
    expect(result.issues[0]?.row).toBe(1);
  });

  it('applies fallbacks with warnings when costPrice, stock, or category are missing or invalid', () => {
    const result = normalizeInventory([
      {
        nombre: 'gorra negra',
        precio: '$ 150.00',
        costo: 'gratis',
        stock: -3,
      },
      {
        nombre: 'cinturón piel',
        precio: '300',
        stock: 7.8,
      },
    ]);

    expect(result.validProducts).toEqual([
      {
        id: 'PROD-001',
        name: 'Gorra Negra',
        category: 'General',
        costPrice: 0,
        salePrice: 150,
        stock: 0,
        minStockAlert: 5,
        isLowStock: true,
        isAvailable: false,
      },
      {
        id: 'PROD-002',
        name: 'Cinturón Piel',
        category: 'General',
        costPrice: 0,
        salePrice: 300,
        stock: 7,
        minStockAlert: 5,
        isLowStock: false,
        isAvailable: true,
      },
    ]);

    expect(result.summary.errorCount).toBe(0);
    expect(result.summary.warningCount).toBe(4);
    expect(result.summary.lowStockCount).toBe(1);
    expect(result.issues.every((issue) => issue.severity === 'warning')).toBe(true);
  });

  it('deduplicates products by ID and normalized name, keeping the first occurrence', () => {
    const result = normalizeInventory([
      { id: 'A-100', nombre: 'Mochila Escolar', costo: 200, precio: 450, stock: 10 },
      { id: 'a-100', nombre: 'Mochila Diferente', costo: 210, precio: 460, stock: 5 },
      { id: 'A-200', nombre: '  mochila   ESCOLAR ', costo: 220, precio: 470, stock: 3 },
    ]);

    expect(result.validProducts).toHaveLength(1);
    expect(result.validProducts[0]?.id).toBe('A-100');
    expect(result.validProducts[0]?.name).toBe('Mochila Escolar');
    expect(result.summary.warningCount).toBe(2);
    expect(result.issues.map((i) => i.field)).toEqual(['id', 'name']);
    expect(result.issues.map((i) => i.row)).toEqual([2, 3]);
  });

  it('computes isLowStock and isAvailable accurately including custom minStockAlert', () => {
    const result = normalizeInventory([
      { nombre: 'Item Agotado', costo: 10, precio: 25, stock: 0 },
      { nombre: 'Item En Umbral', costo: 10, precio: 25, stock: 5 },
      { nombre: 'Item Umbral Custom', costo: 10, precio: 25, stock: 8, stock_minimo: 10 },
      { nombre: 'Item Saludable', costo: 10, precio: 25, stock: 11, stock_minimo: 10 },
    ]);

    expect(result.validProducts.map((p) => ({
      name: p.name,
      isLowStock: p.isLowStock,
      isAvailable: p.isAvailable,
    }))).toEqual([
      { name: 'Item Agotado', isLowStock: true, isAvailable: false },
      { name: 'Item En Umbral', isLowStock: true, isAvailable: true },
      { name: 'Item Umbral Custom', isLowStock: true, isAvailable: true },
      { name: 'Item Saludable', isLowStock: false, isAvailable: true },
    ]);
    expect(result.summary.lowStockCount).toBe(3);
  });
});
