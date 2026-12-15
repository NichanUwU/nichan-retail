import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import Papa from 'papaparse';
import {
  AlertCircle,
  AlertTriangle,
  Download,
  Percent,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { normalizeInventory } from '@nichan-retail/core-normalizer';
import {
  simulateMargins,
  type MarginSimulationItem,
  type SimulationParams,
} from '@nichan-retail/margin-simulator';
import { SAMPLE_DIRTY_INVENTORY } from '../data/sampleInventory';
import { useAppStore } from '../store/useAppStore';
import { parseSpreadsheetFile } from '../utils/fileParser';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(amount);
}

function exportSimulatedCsv(items: MarginSimulationItem[]): void {
  const rows = items.map((item) => ({
    id: item.productId,
    producto: item.productName,
    categoria: item.category,
    stock: item.stock,
    costo_actual: item.currentCost,
    costo_simulado: item.simulatedCost,
    precio_actual: item.currentPrice,
    precio_simulado: item.simulatedPrice,
    comision_pasarela: item.gatewayFeeAmount,
    ganancia_neta_unitaria: item.netProfit,
    margen_actual_pct: item.currentMarginPercent,
    margen_simulado_pct: item.netMarginPercent,
    en_riesgo: item.isBelowMinMargin ? 'Sí' : 'No',
    con_perdida: item.isNegativeProfit ? 'Sí' : 'No',
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'precios-simulados.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function MarginsPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const validProducts = useAppStore((state) => state.validProducts);
  const setNormalizationResult = useAppStore((state) => state.setNormalizationResult);

  const [uploadError, setUploadError] = useState<string | null>(null);
  const [params, setParams] = useState<SimulationParams>({
    discountPercent: 10,
    costIncreasePercent: 0,
    gatewayFeePercent: 3.5,
    minMarginThreshold: 15,
    targetCategory: 'all',
  });

  const categories = useMemo(() => {
    const unique = Array.from(new Set(validProducts.map((p) => p.category)));
    return unique.sort((a, b) => a.localeCompare(b, 'es'));
  }, [validProducts]);

  const simulation = useMemo(
    () => simulateMargins(validProducts, params),
    [validProducts, params],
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Módulo 3: Simulador de Márgenes
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Evalúa en tiempo real el impacto de descuentos, alzas de costo y comisiones de terminal
            sobre tu ganancia neta.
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

          {simulation.items.length > 0 && (
            <button
              type="button"
              onClick={() => exportSimulatedCsv(simulation.items)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
            >
              <Download className="w-4 h-4" />
              Exportar precios simulados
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
            Sube un archivo CSV/Excel, carga los datos de prueba o normaliza tu inventario en el
            Módulo 1.
          </p>
        </div>
      ) : (
        <>
          {/* Interactive Controls */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="discount-range">Descuento (%)</label>
                <span className="font-bold text-slate-900">{params.discountPercent}%</span>
              </div>
              <input
                id="discount-range"
                type="range"
                min={0}
                max={80}
                step={1}
                value={params.discountPercent}
                onChange={(e) =>
                  setParams({ ...params, discountPercent: Number(e.target.value) })
                }
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <label
                htmlFor="target-category"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Aplicar descuento a
              </label>
              <select
                id="target-category"
                value={params.targetCategory ?? 'all'}
                onChange={(e) => setParams({ ...params, targetCategory: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="all">Todas las categorías</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="cost-range">Aumento de costo (%)</label>
                <span className="font-bold text-slate-900">{params.costIncreasePercent}%</span>
              </div>
              <input
                id="cost-range"
                type="range"
                min={0}
                max={50}
                step={1}
                value={params.costIncreasePercent}
                onChange={(e) =>
                  setParams({ ...params, costIncreasePercent: Number(e.target.value) })
                }
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="fee-range">Comisión pasarela (%)</label>
                <span className="font-bold text-slate-900">{params.gatewayFeePercent}%</span>
              </div>
              <input
                id="fee-range"
                type="range"
                min={0}
                max={15}
                step={0.5}
                value={params.gatewayFeePercent}
                onChange={(e) =>
                  setParams({ ...params, gatewayFeePercent: Number(e.target.value) })
                }
                className="w-full accent-emerald-600"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="min-margin-range">Margen mínimo (%)</label>
                <span className="font-bold text-slate-900">{params.minMarginThreshold}%</span>
              </div>
              <input
                id="min-margin-range"
                type="range"
                min={0}
                max={50}
                step={1}
                value={params.minMarginThreshold}
                onChange={(e) =>
                  setParams({ ...params, minMarginThreshold: Number(e.target.value) })
                }
                className="w-full accent-emerald-600"
              />
            </div>
          </section>

          {/* KPI Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Ganancia proyectada en stock</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <p
                className={`mt-2 text-2xl font-bold ${
                  simulation.summary.totalProjectedProfit < 0 ? 'text-red-700' : 'text-slate-900'
                }`}
              >
                {formatCurrency(simulation.summary.totalProjectedProfit)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Sobre existencias actuales</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Margen neto promedio</span>
                <Percent className="w-4 h-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {simulation.summary.averageNetMarginPercent}%
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Umbral mínimo: {params.minMarginThreshold}%
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Productos en riesgo</span>
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-amber-600">
                {simulation.summary.belowMinMarginCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Debajo del margen mínimo</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Vendiendo a pérdida</span>
                <TrendingDown className="w-4 h-4 text-red-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-red-700">
                {simulation.summary.negativeProfitCount}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Ganancia neta negativa</p>
            </div>
          </section>

          {/* Comparative Table */}
          <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">
                Comparativa Actual vs. Simulada ({simulation.items.length} productos)
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Producto</th>
                    <th className="px-4 py-3">Categoría</th>
                    <th className="px-4 py-3 text-right">Stock</th>
                    <th className="px-4 py-3 text-right">Costo sim.</th>
                    <th className="px-4 py-3 text-right">Precio actual → sim.</th>
                    <th className="px-4 py-3 text-right">Comisión</th>
                    <th className="px-4 py-3 text-right">Ganancia neta</th>
                    <th className="px-4 py-3 text-right">Margen actual → sim.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {simulation.items.map((item) => {
                    const rowHighlight = item.isNegativeProfit
                      ? 'bg-red-50/70 hover:bg-red-50'
                      : item.isBelowMinMargin
                        ? 'bg-amber-50/60 hover:bg-amber-50'
                        : 'hover:bg-slate-50';

                    return (
                      <tr key={item.productId} className={rowHighlight}>
                        <td className="px-4 py-3 font-medium text-slate-900">
                          {item.productName}
                        </td>
                        <td className="px-4 py-3 text-slate-600">{item.category}</td>
                        <td className="px-4 py-3 text-right text-slate-700">{item.stock}</td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {formatCurrency(item.simulatedCost)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-slate-400 line-through mr-1.5 text-xs">
                            {formatCurrency(item.currentPrice)}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {formatCurrency(item.simulatedPrice)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right text-slate-600">
                          {formatCurrency(item.gatewayFeeAmount)}
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-semibold ${
                            item.isNegativeProfit ? 'text-red-700' : 'text-emerald-700'
                          }`}
                        >
                          {formatCurrency(item.netProfit)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <span className="text-slate-400 text-xs mr-1.5">
                            {item.currentMarginPercent}% →
                          </span>
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${
                              item.isNegativeProfit
                                ? 'bg-red-100 text-red-700'
                                : item.isBelowMinMargin
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            {item.netMarginPercent}%
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
