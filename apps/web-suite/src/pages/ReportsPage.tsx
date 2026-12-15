import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  Check,
  Copy,
  CreditCard,
  DollarSign,
  Landmark,
  MessageSquare,
  PackageX,
  Receipt,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import {
  generateClosingSummaryText,
  generateSalesReport,
  normalizeSales,
  type PaymentMethod,
} from '@nichan-retail/sales-reporter';
import { SAMPLE_DAILY_SALES } from '../data/sampleSales';
import { useAppStore } from '../store/useAppStore';
import { parseSpreadsheetFile } from '../utils/fileParser';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN',
  }).format(amount);
}

const PAYMENT_META: Record<
  PaymentMethod,
  { label: string; barClass: string; icon: typeof Banknote }
> = {
  efectivo: { label: 'Efectivo', barClass: 'bg-emerald-500', icon: Banknote },
  tarjeta: { label: 'Tarjeta', barClass: 'bg-blue-500', icon: CreditCard },
  transferencia: { label: 'Transferencia', barClass: 'bg-purple-500', icon: Landmark },
  otro: { label: 'Otros', barClass: 'bg-slate-400', icon: Receipt },
};

export function ReportsPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const validProducts = useAppStore((state) => state.validProducts);
  const sales = useAppStore((state) => state.sales);
  const salesFileName = useAppStore((state) => state.salesFileName);
  const setSales = useAppStore((state) => state.setSales);

  const [businessName, setBusinessName] = useState('Mi Tienda Nichan');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const report = useMemo(
    () => generateSalesReport(sales, validProducts.length > 0 ? validProducts : undefined),
    [sales, validProducts],
  );

  const closingSummary = useMemo(
    () => generateClosingSummaryText(report, businessName),
    [report, businessName],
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
      const normalized = normalizeSales(rawRows);
      if (normalized.length === 0) {
        setUploadError('No se encontraron registros de venta válidos en el archivo.');
        return;
      }
      setSales(normalized, file.name);
    } catch (error) {
      setUploadError(
        error instanceof Error ? error.message : 'No se pudo procesar el archivo de ventas.',
      );
    }
  }

  function handleLoadSampleSales() {
    setUploadError(null);
    const normalized = normalizeSales(SAMPLE_DAILY_SALES);
    setSales(normalized, 'ventas-dia-prueba.csv');
  }

  async function handleCopySummary() {
    try {
      await navigator.clipboard.writeText(closingSummary);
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
            Módulo 5: Reporte de Ventas y Cierre de Caja
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Analiza ingresos, desglose por método de pago, productos estrella y genera el resumen de
            cierre para WhatsApp.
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
            Subir ventas CSV / Excel
          </button>

          <button
            type="button"
            onClick={handleLoadSampleSales}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-emerald-400" />
            Cargar ventas del día de prueba
          </button>
        </div>
      </div>

      {uploadError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2.5">
          <AlertCircle className="w-5 h-5 flex-shrink-0 text-red-600" />
          <span>{uploadError}</span>
        </div>
      )}

      {sales.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm">
          <p className="text-base font-semibold text-slate-800">
            Aún no hay ventas cargadas
          </p>
          <p className="mt-1 text-sm text-slate-600">
            Sube un archivo CSV/Excel con tus ventas del día o usa{' '}
            <strong>&quot;Cargar ventas del día de prueba&quot;</strong>.
            {validProducts.length > 0 &&
              ` Se cruzarán automáticamente con tus ${validProducts.length} productos en inventario.`}
          </p>
        </div>
      ) : (
        <>
          {salesFileName && (
            <p className="text-xs text-slate-500">
              Archivo analizado: <strong className="text-slate-700">{salesFileName}</strong> ·{' '}
              {sales.length} líneas de venta
              {validProducts.length > 0 &&
                ` · Cruzado con ${validProducts.length} productos de inventario`}
            </p>
          )}

          {/* KPI Cards */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Ingresos totales</span>
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(report.totalRevenue)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {report.totalUnitsSold} unidades vendidas
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Tickets / Operaciones</span>
                <Receipt className="w-4 h-4 text-blue-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{report.transactionCount}</p>
              <p className="text-xs text-slate-500 mt-0.5">Operaciones únicas</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Ticket promedio</span>
                <TrendingUp className="w-4 h-4 text-purple-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">
                {formatCurrency(report.averageTicket)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">Por operación</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
                <span>Ganancia neta estimada</span>
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {report.hasInventoryCostData
                  ? formatCurrency(report.estimatedNetProfit)
                  : 'Sin costos'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {report.hasInventoryCostData
                  ? `Costo est.: ${formatCurrency(report.estimatedCost)}`
                  : 'Carga inventario en Módulo 1 para calcular'}
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Payment Breakdown + Top Products + Stagnant */}
            <div className="lg:col-span-7 space-y-6">
              {/* Payment Breakdown */}
              <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
                <h2 className="font-semibold text-slate-900">Desglose por método de pago</h2>
                <div className="space-y-3">
                  {report.paymentBreakdown.map((item) => {
                    const meta = PAYMENT_META[item.method];
                    const Icon = meta.icon;
                    return (
                      <div key={item.method} className="space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 font-medium text-slate-800">
                            <Icon className="w-4 h-4 text-slate-500" />
                            {meta.label}
                            <span className="text-xs text-slate-400">({item.count} mov.)</span>
                          </span>
                          <span className="font-semibold text-slate-900">
                            {formatCurrency(item.amount)}{' '}
                            <span className="text-xs font-normal text-slate-500">
                              ({item.percentage}%)
                            </span>
                          </span>
                        </div>
                        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${meta.barClass}`}
                            style={{ width: `${Math.min(100, item.percentage)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Top Products */}
              <section className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-slate-200">
                  <h2 className="font-semibold text-slate-900">Top 5 productos más vendidos</h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 text-xs uppercase border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">#</th>
                        <th className="px-4 py-3">Producto</th>
                        <th className="px-4 py-3 text-right">Unidades</th>
                        <th className="px-4 py-3 text-right">Ingresos</th>
                        <th className="px-4 py-3 text-right">Ganancia est.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.topProducts.map((prod, idx) => (
                        <tr key={`${prod.productId}-${idx}`} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-bold text-slate-500">{idx + 1}</td>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {prod.productName}
                          </td>
                          <td className="px-4 py-3 text-right">{prod.unitsSold}</td>
                          <td className="px-4 py-3 text-right font-semibold text-slate-900">
                            {formatCurrency(prod.revenue)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-emerald-700">
                            {formatCurrency(prod.estimatedProfit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Stagnant Products */}
              {report.stagnantProducts.length > 0 && (
                <section className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2">
                  <h2 className="font-semibold text-amber-900 flex items-center gap-2 text-sm">
                    <PackageX className="w-4 h-4 text-amber-700" />
                    Productos con stock sin rotación ({report.stagnantProducts.length})
                  </h2>
                  <p className="text-xs text-amber-800">
                    Estos productos tienen existencias disponibles en inventario pero no registraron
                    ventas hoy:
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {report.stagnantProducts.map((prod) => (
                      <span
                        key={prod.id}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-amber-200 text-xs font-medium text-amber-900"
                      >
                        <AlertTriangle className="w-3 h-3 text-amber-600" />
                        {prod.name} ({prod.stock} u.)
                      </span>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Right: Closing Summary for WhatsApp */}
            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4 h-fit">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  Resumen de cierre (WhatsApp)
                </h2>
                <button
                  type="button"
                  onClick={() => void handleCopySummary()}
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
                      Copiar cierre
                    </>
                  )}
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nombre del negocio
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <textarea
                readOnly
                value={closingSummary}
                rows={15}
                className="w-full p-3 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none"
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
