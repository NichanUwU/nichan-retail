import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckSquare,
  Printer,
  QrCode,
  Sparkles,
  Square,
  Upload,
} from 'lucide-react';
import { normalizeInventory } from '@nichan-retail/core-normalizer';
import {
  generateQrLabels,
  type QrLabelConfig,
  type QrLabelItem,
} from '@nichan-retail/qr-labeler';
import { SAMPLE_DIRTY_INVENTORY } from '../data/sampleInventory';
import { useAppStore } from '../store/useAppStore';
import { parseSpreadsheetFile } from '../utils/fileParser';

const CURRENCIES = ['MXN', 'USD', 'COP', 'ARS', 'EUR'] as const;

export function QrLabelsPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const validProducts = useAppStore((state) => state.validProducts);
  const setNormalizationResult = useAppStore((state) => state.setNormalizationResult);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [columns, setColumns] = useState<2 | 3 | 4>(3);
  const [config, setConfig] = useState<QrLabelConfig>({
    mode: 'whatsapp',
    catalogBaseUrl: 'https://mitienda.com/catalogo.html',
    whatsappPhone: '525512345678',
    storeName: 'Mi Tienda Nichan',
    currency: 'MXN',
    includePrice: true,
  });

  const [labels, setLabels] = useState<QrLabelItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Auto-select all products when validProducts changes
  useEffect(() => {
    setSelectedIds(validProducts.map((p) => p.id));
  }, [validProducts]);

  const selectedProducts = useMemo(() => {
    const idSet = new Set(selectedIds);
    return validProducts.filter((product) => idSet.has(product.id));
  }, [validProducts, selectedIds]);

  useEffect(() => {
    let cancelled = false;
    if (selectedProducts.length === 0) {
      setLabels([]);
      return;
    }

    setIsGenerating(true);
    void generateQrLabels(selectedProducts, config)
      .then((result) => {
        if (!cancelled) {
          setLabels(result);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsGenerating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProducts, config]);

  async function handleFileUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setUploadError(null);
    try {
      const rawRows = await parseSpreadsheetFile(file);
      const result = normalizeInventory(rawRows);
      setNormalizationResult(result, file.name);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'No se pudo procesar el archivo.',
      );
    }
  }

  function handleLoadSample() {
    setUploadError(null);
    const result = normalizeInventory(SAMPLE_DIRTY_INVENTORY);
    setNormalizationResult(result, 'inventario-prueba-sucio.csv');
  }

  function toggleProduct(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function selectAll() {
    setSelectedIds(validProducts.map((p) => p.id));
  }

  function deselectAll() {
    setSelectedIds([]);
  }

  const gridColsClass =
    columns === 2
      ? 'grid-cols-1 sm:grid-cols-2 print:grid-cols-2'
      : columns === 4
        ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-4'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3';

  return (
    <div className="space-y-6">
      {/* Header (hidden when printing) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Módulo 4: Etiquetas QR Imprimibles
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Genera etiquetas con código QR hacia tu catálogo web o pedido directo por WhatsApp y
            envíalas a imprimir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
          >
            <Upload className="w-4 h-4" />
            Subir CSV / Excel
          </button>

          {validProducts.length === 0 && (
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              Cargar datos de prueba
            </button>
          )}

          {labels.length > 0 && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
            >
              <Printer className="w-4 h-4" />
              Imprimir etiquetas ({labels.length})
            </button>
          )}
        </div>
      </div>

      {uploadError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2.5 print:hidden">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
          <span>{uploadError}</span>
        </div>
      )}

      {validProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm print:hidden">
          <p className="text-base font-semibold text-slate-800">
            No hay productos cargados todavía
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Sube un archivo CSV/Excel, carga los datos de prueba o normaliza tu inventario en el
            Módulo 1.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:block">
          {/* Controls & Product Selector (hidden when printing) */}
          <div className="lg:col-span-4 space-y-5 print:hidden">
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                <QrCode className="w-4 h-4 text-emerald-600" />
                Configuración de etiquetas
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Destino del código QR
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, mode: 'whatsapp' })}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                      config.mode === 'whatsapp'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    WhatsApp directo
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfig({ ...config, mode: 'catalog-url' })}
                    className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                      config.mode === 'catalog-url'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    URL de catálogo
                  </button>
                </div>
              </div>

              {config.mode === 'whatsapp' ? (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Teléfono WhatsApp
                    </label>
                    <input
                      type="text"
                      value={config.whatsappPhone ?? ''}
                      onChange={(e) => setConfig({ ...config, whatsappPhone: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Nombre de tienda
                    </label>
                    <input
                      type="text"
                      value={config.storeName ?? ''}
                      onChange={(e) => setConfig({ ...config, storeName: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    URL base del catálogo
                  </label>
                  <input
                    type="url"
                    value={config.catalogBaseUrl ?? ''}
                    onChange={(e) => setConfig({ ...config, catalogBaseUrl: e.target.value })}
                    placeholder="https://mitienda.com/catalogo.html"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Moneda</label>
                  <select
                    value={config.currency ?? 'MXN'}
                    onChange={(e) => setConfig({ ...config, currency: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {CURRENCIES.map((cur) => (
                      <option key={cur} value={cur}>
                        {cur}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Columnas / tamaño
                  </label>
                  <select
                    value={columns}
                    onChange={(e) => setColumns(Number(e.target.value) as 2 | 3 | 4)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value={2}>2 col. (Grandes)</option>
                    <option value={3}>3 col. (Medianas)</option>
                    <option value={4}>4 col. (Compactas)</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.includePrice ?? true}
                  onChange={(e) => setConfig({ ...config, includePrice: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Mostrar precio en la etiqueta
              </label>
            </section>

            {/* Product multi-selector */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900 text-sm">
                  Productos ({selectedIds.length}/{validProducts.length})
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={selectAll}
                    className="inline-flex items-center gap-1 text-emerald-700 hover:underline font-medium"
                  >
                    <CheckSquare className="w-3.5 h-3.5" />
                    Todos
                  </button>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={deselectAll}
                    className="inline-flex items-center gap-1 text-slate-600 hover:underline font-medium"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Ninguno
                  </button>
                </div>
              </div>

              <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto pr-1">
                {validProducts.map((product) => {
                  const checked = selectedIds.includes(product.id);
                  return (
                    <li key={product.id} className="py-2">
                      <label className="flex items-center gap-2.5 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleProduct(product.id)}
                          className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="flex-1 truncate text-slate-800">{product.name}</span>
                        <span className="text-xs font-mono text-slate-400">{product.id}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          </div>

          {/* Printable Labels Grid */}
          <div className="lg:col-span-8 print:w-full">
            {isGenerating && labels.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                Generando códigos QR...
              </div>
            ) : labels.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500 print:hidden">
                Selecciona al menos un producto para generar sus etiquetas QR.
              </div>
            ) : (
              <div className={`grid gap-4 ${gridColsClass}`}>
                {labels.map((label) => (
                  <article
                    key={label.productId}
                    className="qr-label-card bg-white border border-slate-300 rounded-xl p-4 flex flex-col items-center text-center shadow-sm print:shadow-none print:border-slate-400"
                  >
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {label.category}
                    </span>
                    <h3 className="mt-0.5 text-sm font-bold text-slate-900 line-clamp-2">
                      {label.name}
                    </h3>
                    <img
                      src={label.qrDataUrl}
                      alt={`QR ${label.name}`}
                      className="w-36 h-36 my-2 object-contain"
                    />
                    {label.priceFormatted && (
                      <p className="text-base font-extrabold text-slate-900">
                        {label.priceFormatted}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] font-mono text-slate-500">
                      SKU: {label.productId}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
