import { describe, expect, it } from 'vitest';
import type { NormalizedProduct } from '@nichan-retail/shared-types';
import {
  generateStaticHtml,
  generateWhatsAppText,
  type CatalogConfig,
} from '../src/index.js';

const SAMPLE_PRODUCTS: NormalizedProduct[] = [
  {
    id: 'PROD-001',
    name: 'Camisa Polo Azul',
    category: 'Ropa',
    costPrice: 140,
    salePrice: 299,
    stock: 10,
    minStockAlert: 5,
    isLowStock: false,
    isAvailable: true,
    description: 'Algodón 100%',
    imageUrl: 'https://example.com/polo.jpg',
  },
  {
    id: 'PROD-002',
    name: 'Termo Acero',
    category: 'Hogar',
    costPrice: 90,
    salePrice: 240.5,
    stock: 0,
    minStockAlert: 5,
    isLowStock: true,
    isAvailable: false,
  },
];

const BASE_CONFIG: CatalogConfig = {
  storeName: 'Tienda Nichan',
  whatsappPhone: '+52 55 1234 5678',
  currency: 'MXN',
  accentColor: '#2563eb',
  showOutOfStock: true,
};

describe('generateStaticHtml', () => {
  it('generates self-contained HTML with products, categories, search, and WhatsApp links', () => {
    const html = generateStaticHtml(SAMPLE_PRODUCTS, BASE_CONFIG);

    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Tienda Nichan');
    expect(html).toContain('Camisa Polo Azul');
    expect(html).toContain('Termo Acero');
    expect(html).toContain('id="catalog-search"');
    expect(html).toContain('data-category="Ropa"');
    expect(html).toContain('data-category="Hogar"');
    expect(html).toContain('https://wa.me/525512345678?text=');
    expect(html).toContain('Agotado');
    expect(html).toContain('--accent: #2563eb');
  });

  it('hides out-of-stock products when showOutOfStock is false', () => {
    const html = generateStaticHtml(SAMPLE_PRODUCTS, {
      ...BASE_CONFIG,
      showOutOfStock: false,
    });

    expect(html).toContain('Camisa Polo Azul');
    expect(html).not.toContain('Termo Acero');
  });

  it('escapes HTML special characters and unsafe URLs to prevent XSS', () => {
    const maliciousProducts: NormalizedProduct[] = [
      {
        id: 'XSS-1',
        name: '<script>alert("xss")</script>',
        category: 'Ropa & "Accesorios"',
        costPrice: 10,
        salePrice: 50,
        stock: 3,
        minStockAlert: 5,
        isLowStock: true,
        isAvailable: true,
        description: '<img src=x onerror=alert(1)>',
        imageUrl: 'javascript:alert(1)',
      },
    ];

    const html = generateStaticHtml(maliciousProducts, {
      ...BASE_CONFIG,
      storeName: 'Tienda <script>evil()</script>',
      accentColor: 'red; background:url(javascript:alert(1))',
    });

    expect(html).not.toContain('<script>alert("xss")</script>');
    expect(html).not.toContain('<script>evil()</script>');
    expect(html).not.toContain('<img src=x onerror=alert(1)>');
    expect(html).not.toContain('javascript:alert(1)');
    expect(html).toContain('&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt;');
    expect(html).toContain('--accent: #059669');
  });
});

describe('generateWhatsAppText', () => {
  it('formats Spanish WhatsApp catalog grouped by category with Agotado tag', () => {
    const text = generateWhatsAppText(SAMPLE_PRODUCTS, BASE_CONFIG);

    expect(text).toContain('🛍️ *Catálogo de Tienda Nichan*');
    expect(text).toContain('📂 *Hogar*');
    expect(text).toContain('📂 *Ropa*');
    expect(text).toContain('• Camisa Polo Azul — *$299.00 MXN* ✅');
    expect(text).toContain('• Termo Acero — *$240.50 MXN* ❌ *(Agotado)*');
    expect(text).toContain('https://wa.me/525512345678');
  });

  it('omits out-of-stock products when showOutOfStock is false', () => {
    const text = generateWhatsAppText(SAMPLE_PRODUCTS, {
      ...BASE_CONFIG,
      showOutOfStock: false,
    });

    expect(text).toContain('Camisa Polo Azul');
    expect(text).not.toContain('Termo Acero');
  });
});
