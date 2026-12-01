import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Empresa } from '../types/api';

const STORAGE_KEY = 'barbearia.empresa';

interface EmpresaContextValue {
  empresa: Empresa | null;
  selecionarEmpresa: (empresa: Empresa) => void;
  trocarEmpresa: () => void;
}

const EmpresaContext = createContext<EmpresaContextValue | null>(null);

function carregarEmpresa(): Empresa | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const empresa = JSON.parse(raw) as Empresa;
    return Number.isInteger(empresa.id) && empresa.id > 0 ? empresa : null;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function EmpresaProvider({ children }: { children: ReactNode }) {
  const [empresa, setEmpresa] = useState<Empresa | null>(carregarEmpresa);

  const value = useMemo<EmpresaContextValue>(() => ({
    empresa,
    selecionarEmpresa: (selecionada) => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selecionada));
      setEmpresa(selecionada);
    },
    trocarEmpresa: () => {
      localStorage.removeItem(STORAGE_KEY);
      setEmpresa(null);
    },
  }), [empresa]);

  return <EmpresaContext.Provider value={value}>{children}</EmpresaContext.Provider>;
}

export function useEmpresa() {
  const context = useContext(EmpresaContext);
  if (!context) throw new Error('useEmpresa deve ser usado dentro de EmpresaProvider');
  return context;
}
