import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import EscanerAsistencia from './pages/EscanerAsistencia';
import ProtectedRoute from './components/auth/ProtectedRoute';
import InactivityWrapper from './components/auth/InactivityWrapper';
import { FondoGlobal } from './components/ui/FondoGlobal';
import { TransicionesSuaves } from './components/ui/TransicionesSuaves';

export default function App() {
  return (
    <>
      {/* Fondo animado global (mismo en login, dashboard y escáner). */}
      <FondoGlobal />
      <div className="relative z-10">
        <BrowserRouter>
          <TransicionesSuaves />
          <Toaster position="top-center" richColors />
          <Routes>
            <Route path="/" element={<Login />} />
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <InactivityWrapper>
                  <Dashboard />
                </InactivityWrapper>
              </ProtectedRoute>
            } />
            <Route path="/escanear" element={<EscanerAsistencia />} />
          </Routes>
        </BrowserRouter>
      </div>
    </>
  );
}
