import QRCode from 'qrcode';
import type { NormalizedProduct } from '@nichan-retail/shared-types';

export type QrLabelMode = 'catalog-url' | 'whatsapp';

export interface QrLabelConfig {
  /** Target URL mode: static catalog anchor or direct WhatsApp order message. */
  mode: QrLabelMode;
  /** Base URL for 'catalog-url' mode (e.g. "https://mitienda.com/catalogo.html"). */
  catalogBaseUrl?: string;
  /** WhatsApp phone number for 'whatsapp' mode. */
  whatsappPhone?: string;
  /** Optional store name included in the pre-filled WhatsApp message. */
  storeName?: string;
  /** Currency code label (default: "MXN"). */
  currency?: string;
  /** Whether to include formatted price on the label (default: true). */
  includePrice?: boolean;
}

export interface QrLabelItem {
  productId: string;
  name: string;
  category: string;
  priceFormatted: string | null;
  targetUrl: string;
  qrDataUrl: string;
}

const DEFAULT_CATALOG_URL = 'https://mitienda.com/catalogo.html';
const DEFAULT_CURRENCY = 'MXN';

/**
 * Formats a product price using es-MX number formatting.
 */
function formatPrice(amount: number, currency: string): string {
  const formatted = new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `$${formatted} ${currency}`;
}

/**
 * Builds the destination URL for a product based on the configured QR mode.
 */
function buildTargetUrl(product: NormalizedProduct, config: QrLabelConfig): string {
  if (config.mode === 'whatsapp') {
    const digits = (config.whatsappPhone ?? '').replace(/\D/g, '');
    const storePrefix = config.storeName?.trim() ? ` ${config.storeName.trim()}` : '';
    const message = `Hola${storePrefix}, me interesa el producto: ${product.name} (SKU: ${product.id})`;
    return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
  }

  const rawBase = config.catalogBaseUrl?.trim() || DEFAULT_CATALOG_URL;
  const baseWithoutHash = rawBase.split('#')[0] ?? DEFAULT_CATALOG_URL;
  return `${baseWithoutHash}#${encodeURIComponent(product.id)}`;
}

/**
 * Generates printable QR label items (with PNG DataURLs) for the provided products.
 */
export async function generateQrLabels(
  products: NormalizedProduct[],
  config: QrLabelConfig,
): Promise<QrLabelItem[]> {
  const currency = (config.currency?.trim() || DEFAULT_CURRENCY).toUpperCase();
  const includePrice = config.includePrice ?? true;

  return Promise.all(
    products.map(async (product) => {
      const targetUrl = buildTargetUrl(product, config);
      const qrDataUrl = await QRCode.toDataURL(targetUrl, {
        width: 220,
        margin: 1,
        errorCorrectionLevel: 'M',
      });

      return {
        productId: product.id,
        name: product.name,
        category: product.category,
        priceFormatted: includePrice ? formatPrice(product.salePrice, currency) : null,
        targetUrl,
        qrDataUrl,
      };
    }),
  );
}
