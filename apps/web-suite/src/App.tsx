import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { NormalizerPage } from './pages/NormalizerPage';
import { PlaceholderPage } from './pages/PlaceholderPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/normalizer" element={<NormalizerPage />} />
          <Route
            path="/catalog"
            element={
              <PlaceholderPage
                title="Módulo 2: Generador de Catálogo"
                description="Próximamente podrás generar tu catálogo HTML autocontenido y textos formateados para WhatsApp con un clic."
              />
            }
          />
          <Route
            path="/margins"
            element={
              <PlaceholderPage
                title="Módulo 3: Simulador de Márgenes"
                description="Próximamente podrás simular descuentos, variaciones de costos y comisiones de pago."
              />
            }
          />
          <Route
            path="/qr-labels"
            element={
              <PlaceholderPage
                title="Módulo 4: Etiquetas QR Imprimibles"
                description="Próximamente podrás generar e imprimir etiquetas con códigos QR para cada producto."
              />
            }
          />
          <Route
            path="/reports"
            element={
              <PlaceholderPage
                title="Módulo 5: Reporte de Ventas y Cierre"
                description="Próximamente podrás analizar tus cierres de caja, productos más vendidos y mercancía sin rotación."
              />
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
