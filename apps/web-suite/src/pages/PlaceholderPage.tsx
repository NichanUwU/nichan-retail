import { Link } from 'react-router-dom';
import { ArrowLeft, Construction, FileSpreadsheet } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface PlaceholderPageProps {
  title: string;
  description: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  const validProducts = useAppStore((state) => state.validProducts);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-sm max-w-2xl mx-auto text-center">
      <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
        <Construction className="w-6 h-6" />
      </div>
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      <p className="mt-2 text-slate-600">{description}</p>

      <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
        {validProducts.length > 0 ? (
          <span>
            Ya tienes <strong>{validProducts.length} productos normalizados</strong> en memoria listos
            para usarse cuando este módulo esté habilitado.
          </span>
        ) : (
          <span>
            Aún no hay inventario cargado en memoria. Puedes preparar tus datos en el{' '}
            <strong>Normalizador</strong>.
          </span>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          to="/normalizer"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700 transition-colors"
        >
          <FileSpreadsheet className="w-4 h-4" />
          Ir al Normalizador
        </Link>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
