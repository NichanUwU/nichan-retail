import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  PackageMinus,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { normalizeInventory } from '@nichan-retail/core-normalizer';
import { SAMPLE_DIRTY_INVENTORY } from '../data/sampleInventory';
import { useAppStore } from '../store/useAppStore';
import { exportProductsToCsv, parseSpreadsheetFile } from '../utils/fileParser';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(amount);
}

export function NormalizerPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const validProducts = useAppStore((state) => state.validProducts);
  const issues = useAppStore((state) => state.issues);
  const summary = useAppStore((state) => state.summary);
  const sourceFileName = useAppStore((state) => state.sourceFileName);
  const setNormalizationResult = useAppStore((state) => state.setNormalizationResult);

  async function processFile(file: File) {
    setParseError(null);
    setIsLoading(true);
    try {
      const rawRows = await parseSpreadsheetFile(file);
      const result = normalizeInventory(rawRows);
      setNormalizationResult(result, file.name);
    } catch (error) {
      setParseError(
        error instanceof Error ? error.message : 'Ocurrió un error al leer el archivo.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
    event.target.value = '';
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  }

  function handleLoadSample() {
    setParseError(null);
    const result = normalizeInventory(SAMPLE_DIRTY_INVENTORY);
    setNormalizationResult(result, 'inventario-prueba-sucio.csv');
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Módulo 1: Normalizador de Inventario
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Sube tu archivo CSV o Excel. Limpiamos precios, estandarizamos columnas y detectamos
            errores automáticamente.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLoadSample}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Cargar inventario de prueba (con errores)
          </button>

          {validProducts.length > 0 && (
            <button
              type="button"
              onClick={() => exportProductsToCsv(validProducts)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Exportar CSV limpio
            </button>
          )}
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            fileInputRef.current?.click();
          }
        }}
        className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-emerald-500 bg-emerald-50'
            : 'border-slate-300 bg-white hover:border-emerald-400 hover:bg-slate-50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.xlsx,.xls"
          onChange={handleFileChange}
          className="hidden"
        />
        <UploadCloud className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
        <p className="text-base font-semibold text-slate-800">
          {isLoading
            ? 'Procesando archivo...'
            : 'Arrastra y suelta tu archivo aquí, o haz clic para seleccionarlo'}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Formatos compatibles: .CSV, .XLSX, .XLS (procesamiento 100% local en tu navegador)
        </p>
        {sourceFileName && (
          <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium">
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            Archivo actual: {sourceFileName}
          </div>
        )}
      </div>

      {parseError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
          <span>{parseError}</span>
        </div>
      )}

      {/* Summary cards */}
      {summary && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Productos válidos</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{summary.validCount}</p>
            <p className="text-xs text-slate-500 mt-0.5">
              de {summary.totalRowsProcessed} filas procesadas
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Errores descartados</span>
              <AlertCircle className="w-4 h-4 text-red-600" />
            </div>
            <p className="mt-2 text-2xl font-bold text-red-700">{summary.errorCount}</p>
            <p className="text-xs text-slate-500 mt-0.5">Filas bloqueadas por datos inválidos</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Advertencias</span>
              <AlertTriangle className="w-4 h-4 text-amber-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-600">{summary.warningCount}</p>
            <p className="text-xs text-slate-500 mt-0.5">Valores corregidos o duplicados</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
              <span>Bajo stock</span>
              <PackageMinus className="w-4 h-4 text-orange-500" />
            </div>
            <p className="mt-2 text-2xl font-bold text-orange-600">{summary.lowStockCount}</p>
            <p className="text-xs text-slate-500 mt-0.5">Productos en umbral mínimo</p>
          </div>
        </div>
      )}

      {/* Results: Audit panel + Clean products table */}
      {summary && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Clean products table */}
          <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                Inventario limpio ({validProducts.length})
              </h2>
            </div>

            {validProducts.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No se encontraron productos válidos en el archivo.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3">ID</th>
                      <th className="px-4 py-3">Producto</th>
                      <th className="px-4 py-3">Categoría</th>
                      <th className="px-4 py-3 text-right">Costo</th>
                      <th className="px-4 py-3 text-right">Precio</th>
                      <th className="px-4 py-3 text-right">Stock</th>
                      <th className="px-4 py-3">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {validProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">
                          {product.id}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-900">{product.name}</td>
                        <td className="px-4 py-3 text-slate-600">{product.category}</td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {formatCurrency(product.costPrice)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-slate-900">
                          {formatCurrency(product.salePrice)}
                        </td>
                        <td className="px-4 py-3 text-right font-medium">{product.stock}</td>
                        <td className="px-4 py-3">
                          {!product.isAvailable ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700">
                              Agotado
                            </span>
                          ) : product.isLowStock ? (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-amber-50 text-amber-700">
                              Bajo stock
                            </span>
                          ) : (
                            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700">
                              Disponible
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Audit panel */}
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-semibold text-slate-900">
                Auditoría de calidad ({issues.length})
              </h2>
            </div>

            {issues.length === 0 ? (
              <div className="p-8 text-center text-sm text-emerald-700">
                ¡Excelente! No se detectaron errores ni advertencias.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
                {issues.map((issue, idx) => {
                  const isError = issue.severity === 'error';
                  return (
                    <li key={`${issue.row}-${issue.field}-${idx}`} className="p-4 text-sm">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-700">
                          Fila {issue.row} · Campo: <code className="font-mono">{issue.field}</code>
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                            isError
                              ? 'bg-red-100 text-red-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {isError ? 'Error' : 'Advertencia'}
                        </span>
                      </div>
                      <p className="text-slate-600 text-xs leading-relaxed">{issue.message}</p>
                      {issue.rawValue !== undefined && issue.rawValue !== '' && (
                        <p className="mt-1 text-[11px] text-slate-400 font-mono truncate">
                          Valor original: {String(issue.rawValue)}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
