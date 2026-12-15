import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Eye,
  MessageSquare,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  generateStaticHtml,
  generateWhatsAppText,
  type CatalogConfig,
} from '@nichan-retail/catalog-generator';
import { normalizeInventory } from '@nichan-retail/core-normalizer';
import { SAMPLE_DIRTY_INVENTORY } from '../data/sampleInventory';
import { useAppStore } from '../store/useAppStore';
import { parseSpreadsheetFile } from '../utils/fileParser';

const CURRENCIES = ['MXN', 'USD', 'COP', 'ARS', 'EUR'] as const;

export function CatalogPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const validProducts = useAppStore((state) => state.validProducts);
  const setNormalizationResult = useAppStore((state) => state.setNormalizationResult);

  const [config, setConfig] = useState<CatalogConfig>({
    storeName: 'Mi Tienda Nichan',
    whatsappPhone: '525512345678',
    currency: 'MXN',
    accentColor: '#059669',
    showOutOfStock: true,
    storeDescription: 'Envíos a todo el país · Pedidos directos por WhatsApp',
  });

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const staticHtml = useMemo(
    () => generateStaticHtml(validProducts, config),
    [validProducts, config],
  );

  const whatsappText = useMemo(
    () => generateWhatsAppText(validProducts, config),
    [validProducts, config],
  );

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

  function handleDownloadHtml() {
    const blob = new Blob([staticHtml], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'catalogo.html');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleCopyWhatsApp() {
    try {
      await navigator.clipboard.writeText(whatsappText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Módulo 2: Generador de Catálogo
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Personaliza tu tienda, previsualiza el catálogo web autocontenido y copia el mensaje
            listo para WhatsApp.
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

          {validProducts.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Descargar catalogo.html
            </button>
          )}
        </div>
      </div>

      {uploadError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
          <span>{uploadError}</span>
        </div>
      )}

      {validProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-800">
            No hay productos cargados todavía
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Sube un archivo CSV/Excel arriba, carga los datos de prueba o normaliza tu inventario
            desde el Módulo 1.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left column: Config form + WhatsApp text */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
              <h2 className="font-semibold text-slate-900">Personalización de tienda</h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre de la tienda
                </label>
                <input
                  type="text"
                  value={config.storeName}
                  onChange={(e) => setConfig({ ...config, storeName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Teléfono de WhatsApp (con lada, ej. 525512345678)
                </label>
                <input
                  type="text"
                  value={config.whatsappPhone}
                  onChange={(e) => setConfig({ ...config, whatsappPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Moneda</label>
                  <select
                    value={config.currency}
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
                    Color de acento
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.accentColor}
                      onChange={(e) => setConfig({ ...config, accentColor: e.target.value })}
                      className="h-9 w-12 rounded border border-slate-300 cursor-pointer"
                    />
                    <span className="text-xs font-mono text-slate-600">{config.accentColor}</span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Descripción corta
                </label>
                <input
                  type="text"
                  value={config.storeDescription ?? ''}
                  onChange={(e) => setConfig({ ...config, storeDescription: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={config.showOutOfStock ?? true}
                  onChange={(e) => setConfig({ ...config, showOutOfStock: e.target.checked })}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                />
                Mostrar productos agotados en el catálogo
              </label>
            </section>

            {/* WhatsApp text panel */}
            <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  Texto para WhatsApp
                </h2>
                <button
                  type="button"
                  onClick={() => void handleCopyWhatsApp()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold transition-colors"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      ¡Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar texto
                    </>
                  )}
                </button>
              </div>

              <textarea
                readOnly
                value={whatsappText}
                rows={10}
                className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
              />
            </section>
          </div>

          {/* Right column: Live HTML preview */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <span className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                <Eye className="w-4 h-4 text-emerald-600" />
                Vista previa en vivo (catalogo.html)
              </span>
              <span className="text-xs text-slate-500">
                {validProducts.length} productos en inventario
              </span>
            </div>
            <iframe
              title="Vista previa del catálogo"
              srcDoc={staticHtml}
              className="w-full h-[640px] border-0 bg-white"
              sandbox="allow-scripts allow-popups"
            />
          </div>
        </div>
      )}
    </div>
  );
}
