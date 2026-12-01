import { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Scissors, Store } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { empresasApi } from '../services/empresas';
import { apiErrorMessage } from '../services/api';
import { useEmpresa } from '../contexts/EmpresaContext';
import { Feedback, LoadingState } from '../components/Feedback';
import type { Empresa } from '../types/api';

export function CompanySelectPage() {
  const { selecionarEmpresa } = useEmpresa();
  const navigate = useNavigate();
  const [empresas, setEmpresas] = useState<Empresa[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    empresasApi.list()
      .then(setEmpresas)
      .catch((cause: unknown) => setError(apiErrorMessage(cause)))
      .finally(() => setLoading(false));
  }, []);

  function escolher(empresa: Empresa) {
    selecionarEmpresa(empresa);
    navigate('/app/dashboard');
  }

  return (
    <main className="company-select-page">
      <section className="company-select-panel">
        <div className="select-brand"><span className="brand-mark"><Scissors size={21} /></span>Barbearia <span>Gestão</span></div>
        <div className="select-intro">
          <span className="eyebrow">BEM-VINDO AO SISTEMA</span>
          <h1>Qual unidade você vai operar?</h1>
          <p>Selecione uma barbearia para acessar a agenda e os dados da recepção.</p>
        </div>
        <Feedback error={error} />

        {loading ? <LoadingState label="Buscando empresas..." /> : (
          <div className="company-grid">
            {empresas.map((empresa) => (
              <button key={empresa.id} className="company-card" onClick={() => escolher(empresa)}>
                <span className="company-card-icon"><Store size={22} /></span>
                <span className="company-card-content">
                  <strong>{empresa.nome}</strong>
                  <small>CNPJ {empresa.cnpj}</small>
                  {empresa.endereco && <small className="company-address"><MapPin size={13} />{empresa.endereco}</small>}
                </span>
                <ArrowRight size={19} className="company-arrow" />
              </button>
            ))}
            {!empresas.length && !error && (
              <div className="select-empty">
                <Store size={25} />
                <strong>Nenhuma empresa cadastrada</strong>
                <span>Cadastre uma empresa pela API para iniciar.</span>
              </div>
            )}
          </div>
        )}
        <div className="select-footer">Sistema de gestão de barbearias · Acesso para recepção</div>
      </section>
    </main>
  );
}
