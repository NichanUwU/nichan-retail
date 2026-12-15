import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  FileSpreadsheet,
  Home,
  Menu,
  Package,
  QrCode,
  Trash2,
  X,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';

interface NavItem {
  to: string;
  label: string;
  icon: typeof Home;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: Home },
  { to: '/normalizer', label: 'Normalizador', icon: FileSpreadsheet },
  { to: '/catalog', label: 'Catálogo Web', icon: BookOpen },
  { to: '/margins', label: 'Márgenes', icon: Calculator },
  { to: '/qr-labels', label: 'Etiquetas QR', icon: QrCode },
  { to: '/reports', label: 'Reportes', icon: BarChart3 },
];

export function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const validProducts = useAppStore((state) => state.validProducts);
  const sales = useAppStore((state) => state.sales);
  const clearInventory = useAppStore((state) => state.clearInventory);
  const clearAllData = useAppStore((state) => state.clearAllData);

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 text-slate-900">
      {/* Mobile header */}
      <header className="md:hidden flex items-center justify-between bg-slate-900 text-white px-4 py-3 print:hidden">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <Package className="w-5 h-5 text-emerald-400" />
          <span>NichanRetail</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          className="p-1.5 rounded-lg hover:bg-slate-800"
          aria-label="Abrir menú"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        className={`${
          mobileMenuOpen ? 'block' : 'hidden'
        } md:block w-full md:w-64 bg-slate-900 text-slate-100 flex-shrink-0 border-r border-slate-800 print:hidden`}
      >
        <div className="hidden md:flex items-center gap-2.5 px-6 py-5 border-b border-slate-800">
          <Package className="w-6 h-6 text-emerald-400" />
          <div>
            <p className="font-bold text-base leading-tight">NichanRetail</p>
            <p className="text-xs text-slate-400">Suite operativa local</p>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge && (
                  <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {(validProducts.length > 0 || sales.length > 0) && (
          <div className="p-3 mt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={clearAllData}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-300 hover:text-red-300 hover:bg-slate-800 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar datos locales
            </button>
          </div>
        )}
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Global active inventory banner */}
        {validProducts.length > 0 && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex items-center gap-2 text-sm text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>
                <strong>Inventario activo:</strong> {validProducts.length} productos listos para
                usar en cualquier módulo
              </span>
            </div>
            <button
              type="button"
              onClick={clearInventory}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 hover:text-red-700 px-2.5 py-1 rounded-md hover:bg-emerald-100 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar memoria
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
