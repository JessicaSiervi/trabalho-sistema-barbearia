import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  ChevronDown,
  CircleUserRound,
  LayoutDashboard,
  Menu,
  Scissors,
  UsersRound,
  UserRoundCog,
  X,
} from 'lucide-react';
import { useEmpresa } from '../contexts/EmpresaContext';

const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/clientes', label: 'Clientes', icon: UsersRound },
  { to: '/app/profissionais', label: 'Profissionais', icon: UserRoundCog },
  { to: '/app/servicos', label: 'Serviços', icon: Scissors },
  { to: '/app/agendamentos', label: 'Agendamentos', icon: CalendarDays },
];

export function MainLayout() {
  const { empresa, trocarEmpresa } = useEmpresa();
  const navigate = useNavigate();
  const [menuAberto, setMenuAberto] = useState(false);

  useEffect(() => {
    if (!menuAberto) return;
    function fecharComEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuAberto(false);
    }
    window.addEventListener('keydown', fecharComEscape);
    return () => window.removeEventListener('keydown', fecharComEscape);
  }, [menuAberto]);

  function alterarEmpresa() {
    trocarEmpresa();
    navigate('/');
  }

  return (
    <div className="app-shell">
      <button className="mobile-menu-button" onClick={() => setMenuAberto(true)} aria-label="Abrir menu" aria-expanded={menuAberto}>
        <Menu size={21} />
      </button>
      {menuAberto && <button className="sidebar-scrim" onClick={() => setMenuAberto(false)} aria-label="Fechar menu" />}
      <aside className={`sidebar${menuAberto ? ' sidebar-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><Scissors size={21} /></div>
          <div><strong>Barbearia</strong><span>Gestão</span></div>
          <button className="icon-button sidebar-close" onClick={() => setMenuAberto(false)} aria-label="Fechar menu">
            <X size={19} />
          </button>
        </div>

        <div className="sidebar-company">
          <span className="sidebar-caption">EMPRESA ATUAL</span>
          <div className="company-chip">
            <span className="company-avatar">{empresa?.nome.charAt(0).toUpperCase()}</span>
            <span className="company-chip-name">{empresa?.nome}</span>
            <ChevronDown size={16} />
          </div>
        </div>

        <nav className="main-nav" aria-label="Navegação principal">
          <span className="sidebar-caption">MENU</span>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link${isActive ? ' nav-link-active' : ''}`}
              onClick={() => setMenuAberto(false)}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="user-avatar"><CircleUserRound size={20} /></span>
            <span><strong>Atendimento</strong><small>Recepção</small></span>
          </div>
          <button className="change-company-button" onClick={alterarEmpresa}>
            <span>Trocar de empresa</span><ChevronDown size={16} className="change-company-chevron" />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-company">
            <span className="topbar-label">Unidade em operação</span>
            <strong>{empresa?.nome}</strong>
          </div>
          <div className="topbar-date">{new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' }).format(new Date())}</div>
        </header>
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}
