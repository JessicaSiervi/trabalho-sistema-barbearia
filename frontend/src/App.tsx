import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { EmpresaProvider, useEmpresa } from './contexts/EmpresaContext';
import { MainLayout } from './components/MainLayout';
import { CompanySelectPage } from './pages/CompanySelectPage';
import { DashboardPage } from './pages/DashboardPage';
import { ClientsPage } from './pages/ClientsPage';
import { ProfessionalsPage } from './pages/ProfessionalsPage';
import { ServicesPage } from './pages/ServicesPage';
import { AppointmentsPage } from './pages/AppointmentsPage';

function CompanyGate({ children }: { children: React.ReactNode }) {
  const { empresa } = useEmpresa();
  return empresa ? <>{children}</> : <Navigate to="/" replace />;
}

function SelectionGate() {
  const { empresa } = useEmpresa();
  return empresa ? <Navigate to="/app/dashboard" replace /> : <CompanySelectPage />;
}

export function App() {
  return (
    <EmpresaProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<SelectionGate />} />
          <Route path="/app" element={<CompanyGate><MainLayout /></CompanyGate>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="clientes" element={<ClientsPage />} />
            <Route path="profissionais" element={<ProfessionalsPage />} />
            <Route path="servicos" element={<ServicesPage />} />
            <Route path="agendamentos" element={<AppointmentsPage />} />
            <Route path="agendamentos/:id" element={<AppointmentsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </EmpresaProvider>
  );
}
