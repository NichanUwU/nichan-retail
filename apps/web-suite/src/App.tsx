import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { CatalogPage } from './pages/CatalogPage';
import { HomePage } from './pages/HomePage';
import { MarginsPage } from './pages/MarginsPage';
import { NormalizerPage } from './pages/NormalizerPage';
import { QrLabelsPage } from './pages/QrLabelsPage';
import { ReportsPage } from './pages/ReportsPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/normalizer" element={<NormalizerPage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/margins" element={<MarginsPage />} />
          <Route path="/qr-labels" element={<QrLabelsPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
