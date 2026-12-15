import type { NormalizedProduct } from '@nichan-retail/shared-types';

export interface CatalogConfig {
  /** Store name displayed in the catalog header and WhatsApp message. */
  storeName: string;
  /** WhatsApp phone number (digits with country code, e.g. "5215512345678"). */
  whatsappPhone: string;
  /** ISO currency code or symbol label (default: "MXN"). */
  currency?: string;
  /** Hex accent color for buttons and highlights (default: "#059669"). */
  accentColor?: string;
  /** Whether to include out-of-stock products (default: true). */
  showOutOfStock?: boolean;
  /** Optional short description shown under the store title. */
  storeDescription?: string;
}

const DEFAULT_CURRENCY = 'MXN';
const DEFAULT_ACCENT_COLOR = '#059669';

/**
 * Escapes HTML special characters to prevent XSS in generated markup.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Sanitizes a CSS hex color, returning the default accent color if invalid.
 */
function sanitizeAccentColor(color?: string): string {
  if (!color) {
    return DEFAULT_ACCENT_COLOR;
  }
  const trimmed = color.trim();
  return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)
    ? trimmed
    : DEFAULT_ACCENT_COLOR;
}

/**
 * Sanitizes an image URL to allow only safe http(s) protocols.
 */
function sanitizeImageUrl(url?: string): string | null {
  if (!url) {
    return null;
  }
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Extracts digits from a phone string for wa.me links.
 */
function sanitizePhone(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Formats a numeric price cleanly using es-MX number formatting.
 */
function formatPrice(amount: number, currency: string): string {
  const formattedNumber = new Intl.NumberFormat('es-MX', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `$${formattedNumber} ${currency}`;
}

/**
 * Filters products according to showOutOfStock configuration.
 */
function filterVisibleProducts(
  products: NormalizedProduct[],
  showOutOfStock: boolean,
): NormalizedProduct[] {
  return showOutOfStock ? products : products.filter((product) => product.isAvailable);
}

/**
 * Generates a complete, self-contained, responsive static HTML catalog
 * with live search, category filtering, and direct WhatsApp order links.
 */
export function generateStaticHtml(
  products: NormalizedProduct[],
  config: CatalogConfig,
): string {
  const storeName = config.storeName.trim() || 'Mi Tienda';
  const currency = (config.currency?.trim() || DEFAULT_CURRENCY).toUpperCase();
  const accentColor = sanitizeAccentColor(config.accentColor);
  const showOutOfStock = config.showOutOfStock ?? true;
  const phoneDigits = sanitizePhone(config.whatsappPhone);
  const storeDescription = config.storeDescription?.trim() ?? '';

  const visibleProducts = filterVisibleProducts(products, showOutOfStock);
  const categories = Array.from(new Set(visibleProducts.map((p) => p.category))).sort((a, b) =>
    a.localeCompare(b, 'es'),
  );

  const categoryButtonsHtml = [
    `<button type="button" class="cat-btn active" data-category="all">Todas (${visibleProducts.length})</button>`,
    ...categories.map((category) => {
      const escapedCat = escapeHtml(category);
      const count = visibleProducts.filter((p) => p.category === category).length;
      return `<button type="button" class="cat-btn" data-category="${escapedCat}">${escapedCat} (${count})</button>`;
    }),
  ].join('\n        ');

  const productCardsHtml = visibleProducts
    .map((product) => {
      const safeId = escapeHtml(product.id);
      const safeName = escapeHtml(product.name);
      const safeCategory = escapeHtml(product.category);
      const safeDescription = product.description ? escapeHtml(product.description) : '';
      const safeImageUrl = sanitizeImageUrl(product.imageUrl);
      const priceLabel = escapeHtml(formatPrice(product.salePrice, currency));
      const searchIndex = escapeHtml(
        `${product.name} ${product.category} ${product.id} ${product.description ?? ''}`.toLowerCase(),
      );

      const waMessage = `Hola ${storeName}, me interesa pedir: ${product.name} (Código: ${product.id}) - ${formatPrice(product.salePrice, currency)}`;
      const waHref = phoneDigits
        ? `https://wa.me/${phoneDigits}?text=${encodeURIComponent(waMessage)}`
        : '#';

      const imageBlock = safeImageUrl
        ? `<div class="card-img-wrap"><img src="${escapeHtml(safeImageUrl)}" alt="${safeName}" loading="lazy" /></div>`
        : `<div class="card-img-placeholder" aria-hidden="true">${safeName.charAt(0).toUpperCase()}</div>`;

      const actionBlock = product.isAvailable
        ? `<a class="btn-wa" href="${escapeHtml(waHref)}" target="_blank" rel="noopener noreferrer">Pedir por WhatsApp</a>`
        : `<span class="btn-disabled" aria-disabled="true">Agotado</span>`;

      const stockBadge = product.isAvailable
        ? `<span class="badge badge-available">Disponible (${product.stock})</span>`
        : `<span class="badge badge-out">Agotado</span>`;

      return `<article class="card" id="${safeId}" data-category="${safeCategory}" data-search="${searchIndex}">
        ${imageBlock}
        <div class="card-body">
          <div class="card-meta">
            <span class="cat-tag">${safeCategory}</span>
            ${stockBadge}
          </div>
          <h2 class="card-title">${safeName}</h2>
          ${safeDescription ? `<p class="card-desc">${safeDescription}</p>` : ''}
          <div class="card-footer">
            <span class="price">${priceLabel}</span>
            ${actionBlock}
          </div>
        </div>
      </article>`;
    })
    .join('\n      ');

  const emptyStateHtml =
    visibleProducts.length === 0
      ? '<p class="empty-msg">No hay productos disponibles para mostrar en este momento.</p>'
      : '<p id="no-results" class="empty-msg" hidden>No se encontraron productos que coincidan con tu búsqueda.</p>';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(storeName)} — Catálogo</title>
  <style>
    :root {
      --accent: ${accentColor};
      --bg: #f8fafc;
      --surface: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --border: #e2e8f0;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: var(--bg);
      color: var(--text);
      line-height: 1.5;
    }
    header {
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 1.5rem 1rem;
      text-align: center;
    }
    header h1 {
      font-size: 1.75rem;
      font-weight: 800;
      color: var(--text);
    }
    header p {
      margin-top: 0.35rem;
      color: var(--muted);
      font-size: 0.95rem;
    }
    .container {
      max-width: 1120px;
      margin: 0 auto;
      padding: 1.25rem 1rem 3rem;
    }
    .controls {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
      margin-bottom: 1.5rem;
    }
    .search-input {
      width: 100%;
      padding: 0.75rem 1rem;
      font-size: 0.95rem;
      border: 1px solid var(--border);
      border-radius: 0.75rem;
      background: var(--surface);
      outline: none;
    }
    .search-input:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.15);
    }
    .categories {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .cat-btn {
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      padding: 0.45rem 0.9rem;
      border-radius: 9999px;
      font-size: 0.85rem;
      font-weight: 500;
      cursor: pointer;
    }
    .cat-btn.active {
      background: var(--accent);
      border-color: var(--accent);
      color: #ffffff;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
      gap: 1.25rem;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 1rem;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
    }
    .card[hidden] { display: none; }
    .card-img-wrap {
      height: 180px;
      background: #f1f5f9;
      overflow: hidden;
    }
    .card-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .card-img-placeholder {
      height: 140px;
      background: linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2.5rem;
      font-weight: 800;
      color: var(--muted);
    }
    .card-body {
      padding: 1rem;
      display: flex;
      flex-direction: column;
      flex: 1;
      gap: 0.5rem;
    }
    .card-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      font-size: 0.75rem;
    }
    .cat-tag {
      color: var(--muted);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.03em;
    }
    .badge {
      padding: 0.15rem 0.5rem;
      border-radius: 9999px;
      font-weight: 600;
      font-size: 0.72rem;
    }
    .badge-available { background: #ecfdf5; color: #047857; }
    .badge-out { background: #fef2f2; color: #b91c1c; }
    .card-title {
      font-size: 1.05rem;
      font-weight: 700;
    }
    .card-desc {
      font-size: 0.85rem;
      color: var(--muted);
    }
    .card-footer {
      margin-top: auto;
      padding-top: 0.75rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .price {
      font-size: 1.2rem;
      font-weight: 800;
      color: var(--text);
    }
    .btn-wa {
      display: inline-block;
      text-align: center;
      text-decoration: none;
      background: var(--accent);
      color: #ffffff;
      font-weight: 600;
      font-size: 0.9rem;
      padding: 0.65rem 1rem;
      border-radius: 0.65rem;
    }
    .btn-disabled {
      display: inline-block;
      text-align: center;
      background: #e2e8f0;
      color: #64748b;
      font-weight: 600;
      font-size: 0.9rem;
      padding: 0.65rem 1rem;
      border-radius: 0.65rem;
    }
    .empty-msg {
      text-align: center;
      color: var(--muted);
      padding: 2.5rem 1rem;
      font-size: 0.95rem;
    }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(storeName)}</h1>
    ${storeDescription ? `<p>${escapeHtml(storeDescription)}</p>` : ''}
  </header>

  <main class="container">
    <section class="controls">
      <input
        id="catalog-search"
        class="search-input"
        type="search"
        placeholder="Buscar producto por nombre, categoría o código..."
        aria-label="Buscar productos"
      />
      <div class="categories" id="category-filters">
        ${categoryButtonsHtml}
      </div>
    </section>

    <section class="grid" id="product-grid">
      ${productCardsHtml}
    </section>
    ${emptyStateHtml}
  </main>

  <script>
    (function () {
      var searchInput = document.getElementById('catalog-search');
      var filterButtons = document.querySelectorAll('.cat-btn');
      var cards = document.querySelectorAll('#product-grid .card');
      var noResults = document.getElementById('no-results');
      var activeCategory = 'all';

      function applyFilters() {
        var query = (searchInput && searchInput.value ? searchInput.value : '').trim().toLowerCase();
        var visibleCount = 0;

        for (var i = 0; i < cards.length; i++) {
          var card = cards[i];
          var cardCat = card.getAttribute('data-category') || '';
          var searchText = card.getAttribute('data-search') || '';
          var matchesCategory = activeCategory === 'all' || cardCat === activeCategory;
          var matchesSearch = !query || searchText.indexOf(query) !== -1;

          if (matchesCategory && matchesSearch) {
            card.removeAttribute('hidden');
            visibleCount += 1;
          } else {
            card.setAttribute('hidden', '');
          }
        }

        if (noResults) {
          if (visibleCount === 0 && cards.length > 0) {
            noResults.removeAttribute('hidden');
          } else {
            noResults.setAttribute('hidden', '');
          }
        }
      }

      if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
      }

      for (var j = 0; j < filterButtons.length; j++) {
        filterButtons[j].addEventListener('click', function () {
          for (var k = 0; k < filterButtons.length; k++) {
            filterButtons[k].classList.remove('active');
          }
          this.classList.add('active');
          activeCategory = this.getAttribute('data-category') || 'all';
          applyFilters();
        });
      }
    })();
  </script>
</body>
</html>`;
}

/**
 * Generates structured plain text in Spanish with emojis, grouped by category,
 * ready to paste into WhatsApp.
 */
export function generateWhatsAppText(
  products: NormalizedProduct[],
  config: CatalogConfig,
): string {
  const storeName = config.storeName.trim() || 'Mi Tienda';
  const currency = (config.currency?.trim() || DEFAULT_CURRENCY).toUpperCase();
  const showOutOfStock = config.showOutOfStock ?? true;
  const visibleProducts = filterVisibleProducts(products, showOutOfStock);

  if (visibleProducts.length === 0) {
    return `🛍️ *${storeName}*\n\nPor el momento no tenemos productos disponibles en el catálogo.`;
  }

  const grouped = new Map<string, NormalizedProduct[]>();
  for (const product of visibleProducts) {
    const existing = grouped.get(product.category);
    if (existing) {
      existing.push(product);
    } else {
      grouped.set(product.category, [product]);
    }
  }

  const sections: string[] = [];
  sections.push(`🛍️ *Catálogo de ${storeName}*`);
  if (config.storeDescription?.trim()) {
    sections.push(`_${config.storeDescription.trim()}_`);
  }

  const sortedCategories = Array.from(grouped.keys()).sort((a, b) => a.localeCompare(b, 'es'));
  for (const category of sortedCategories) {
    const items = grouped.get(category) ?? [];
    const lines = items.map((item) => {
      const price = formatPrice(item.salePrice, currency);
      const status = item.isAvailable ? '✅' : '❌ *(Agotado)*';
      return `• ${item.name} — *${price}* ${status}`;
    });
    sections.push(`\n📂 *${category}*\n${lines.join('\n')}`);
  }

  const phoneDigits = sanitizePhone(config.whatsappPhone);
  if (phoneDigits) {
    sections.push(`\n📲 *Haz tu pedido aquí:* https://wa.me/${phoneDigits}`);
  }

  return sections.join('\n');
}
