import { describe, expect, it } from 'vitest';
import type { NormalizedProduct } from '@nichan-retail/shared-types';
import { generateQrLabels } from '../src/index.js';

const SAMPLE_PRODUCTS: NormalizedProduct[] = [
  {
    id: 'CAM-001',
    name: 'Camisa Polo Azul',
    category: 'Ropa',
    costPrice: 140,
    salePrice: 299,
    stock: 10,
    minStockAlert: 5,
    isLowStock: false,
    isAvailable: true,
  },
  {
    id: 'TEN 002',
    name: 'Tenis Deportivos & Más',
    category: 'Calzado',
    costPrice: 400,
    salePrice: 899.5,
    stock: 3,
    minStockAlert: 5,
    isLowStock: true,
    isAvailable: true,
  },
];

describe('generateQrLabels', () => {
  it('builds catalog-url targetUrls with #id anchor and valid PNG DataURLs', async () => {
    const labels = await generateQrLabels(SAMPLE_PRODUCTS, {
      mode: 'catalog-url',
      catalogBaseUrl: 'https://mitienda.com/catalogo.html#old-hash',
      currency: 'MXN',
      includePrice: true,
    });

    expect(labels).toHaveLength(2);
    expect(labels[0]).toMatchObject({
      productId: 'CAM-001',
      name: 'Camisa Polo Azul',
      category: 'Ropa',
      priceFormatted: '$299.00 MXN',
      targetUrl: 'https://mitienda.com/catalogo.html#CAM-001',
    });
    expect(labels[1]?.targetUrl).toBe('https://mitienda.com/catalogo.html#TEN%20002');
    expect(labels[0]?.qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
    expect(labels[1]?.qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('builds WhatsApp targetUrls with proper encoding and omits price when includePrice is false', async () => {
    const labels = await generateQrLabels([SAMPLE_PRODUCTS[1]!], {
      mode: 'whatsapp',
      whatsappPhone: '+52 55 1234 5678',
      storeName: 'Tienda Nichan',
      includePrice: false,
    });

    expect(labels).toHaveLength(1);
    const label = labels[0]!;
    expect(label.priceFormatted).toBeNull();
    expect(label.targetUrl).toContain('https://wa.me/525512345678?text=');

    const decodedQuery = decodeURIComponent(label.targetUrl.split('?text=')[1] ?? '');
    expect(decodedQuery).toContain('Tienda Nichan');
    expect(decodedQuery).toContain('Tenis Deportivos & Más');
    expect(decodedQuery).toContain('SKU: TEN 002');
    expect(label.qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });
});
