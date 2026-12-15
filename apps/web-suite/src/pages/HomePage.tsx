import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calculator,
  FileSpreadsheet,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

interface ToolCard {
  to: string;
  title: string;
  description: string;
  icon: typeof FileSpreadsheet;
  status: 'Disponible' | 'Próximamente';
  accentClass: string;
}

const TOOLS: ToolCard[] = [
  {
    to: '/normalizer',
    title: '1. Normalizador de Inventario',
    description:
      'Limpia archivos CSV o Excel desordenados, detecta errores, elimina duplicados y prepara tus productos.',
    icon: FileSpreadsheet,
    status: 'Disponible',
    accentClass: 'bg-emerald-100 text-emerald-700',
  },
  {
    to: '/catalog',
    title: '2. Generador de Catálogo',
    description:
      'Crea un catálogo web HTML autocontenido y mensajes formateados listos para compartir por WhatsApp.',
    icon: BookOpen,
    status: 'Próximamente',
    accentClass: 'bg-blue-100 text-blue-700',
  },
  {
    to: '/margins',
    title: '3. Simulador de Márgenes',
    description:
      'Calcula el impacto de descuentos, aumentos de costo y comisiones de pasarela sobre tu ganancia neta.',
    icon: Calculator,
    status: 'Próximamente',
    accentClass: 'bg-amber-100 text-amber-700',
  },
  {
    to: '/qr-labels',
    title: '4. Etiquetas QR Imprimibles',
    description:
      'Genera etiquetas con códigos QR hacia tu catálogo o pedido directo por WhatsApp listas para imprimir.',
    icon: QrCode,
    status: 'Próximamente',
    accentClass: 'bg-purple-100 text-purple-700',
  },
  {
    to: '/reports',
    title: '5. Reporte de Ventas y Cierre',
    description:
      'Analiza tus ingresos por método de pago, productos más vendidos y mercancía sin rotación.',
    icon: BarChart3,
    status: 'Próximamente',
    accentClass: 'bg-rose-100 text-rose-700',
  },
];

export function HomePage() {
  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-medium mb-4">
          <ShieldCheck className="w-4 h-4" />
          100% Local en tu navegador · Sin servidores ni bases de datos
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
          Bienvenido a NichanRetail
        </h1>
        <p className="mt-2 text-slate-600 max-w-2xl">
          Automatiza la gestión operativa de tu negocio. Sube tu inventario una sola vez en el{' '}
          <strong>Normalizador</strong> y utilízalo al instante en cualquiera de las herramientas de
          la suite.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isAvailable = tool.status === 'Disponible';
          return (
            <Link
              key={tool.to}
              to={tool.to}
              className="group bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className={`p-2.5 rounded-lg ${tool.accentClass}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={`text-xs font-medium px-2.5 py-1 rounded-full ${
                      isAvailable
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tool.status}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                  {tool.title}
                </h2>
                <p className="mt-1.5 text-sm text-slate-600">{tool.description}</p>
              </div>

              <div className="mt-5 flex items-center gap-1.5 text-sm font-medium text-emerald-700">
                <span>{isAvailable ? 'Abrir herramienta' : 'Ver vista previa'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
