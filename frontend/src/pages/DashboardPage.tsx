import { useEffect, useState } from 'react';
import { ArrowRight, CalendarCheck2, CalendarClock, CalendarDays, CircleDollarSign, Clock3, Plus, Scissors, UsersRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { Feedback, EmptyState, LoadingState } from '../components/Feedback';
import { StatusBadge } from '../components/StatusBadge';
import { agendamentosApi } from '../services/agendamentos';
import { apiErrorMessage } from '../services/api';
import type { Agendamento, ResumoAgenda } from '../types/api';
import { dataHora, hora } from '../utils/format';

export function DashboardPage() {
  const [resumo, setResumo] = useState<ResumoAgenda | null>(null);
  const [pendentes, setPendentes] = useState<Agendamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([agendamentosApi.summary(), agendamentosApi.list({ status: 'AGENDADO' })])
      .then(([dashboard, agenda]) => {
        setResumo(dashboard);
        setPendentes(agenda);
      })
      .catch((cause: unknown) => setError(apiErrorMessage(cause)))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Resumo da operação e dos horários que precisam de atenção."
        action={<Link className="button button-primary" to="/app/agendamentos"><Plus size={17} />Novo agendamento</Link>}
      />
      <Feedback error={error} />
      {loading ? <LoadingState label="Carregando indicadores..." /> : resumo && (
        <>
          <section className="metric-grid">
            <Metric icon={<CalendarDays />} label="Agendamentos hoje" value={resumo.doDia} tone="blue" />
            <Metric icon={<CalendarClock />} label="Pendentes" value={resumo.pendentes} tone="amber" />
            <Metric icon={<CalendarCheck2 />} label="Concluídos · total" value={resumo.concluidos} tone="green" />
            <Metric icon={<CircleDollarSign />} label="Cancelamentos · total" value={resumo.cancelados} tone="gray" />
          </section>

          <div className="dashboard-secondary">
            <div className="summary-note"><UsersRound size={17} /><strong>{resumo.clientes}</strong> clientes cadastrados</div>
            <div className="summary-note"><Scissors size={17} /><strong>{resumo.profissionais}</strong> profissionais ativos</div>
          </div>

          <section className="dashboard-columns">
            <div className="surface-card">
              <div className="section-heading">
                <div><h2>Próximos horários</h2><p>Os atendimentos futuros da unidade</p></div>
                <Link to="/app/agendamentos" className="text-link">Ver agenda <ArrowRight size={15} /></Link>
              </div>
              {resumo.proximos.length ? (
                <div className="upcoming-list">
                  {resumo.proximos.slice(0, 5).map((item) => (
                    <Link to={`/app/agendamentos/${item.id}`} className="upcoming-item" key={item.id}>
                      <span className="upcoming-time"><strong>{hora(item.inicio)}</strong><small>{dataHora(item.inicio).split(',')[0]}</small></span>
                      <span className="upcoming-person"><strong>{item.cliente.nome}</strong><small>{item.profissional.nome} · {item.servicos.map((s) => s.nomeCobrado).join(', ')}</small></span>
                      <StatusBadge status={item.status} />
                    </Link>
                  ))}
                </div>
              ) : <EmptyState title="Nenhum horário futuro" detail="Os novos agendamentos aparecerão aqui." />}
            </div>

            <div className="surface-card">
              <div className="section-heading">
                <div><h2>Agendamentos em aberto</h2><p>Registros ainda não finalizados</p></div>
                <span className="count-pill">{pendentes.length}</span>
              </div>
              {pendentes.length ? (
                <div className="pending-list">
                  {pendentes.slice(0, 6).map((item) => (
                    <Link to={`/app/agendamentos/${item.id}`} className="pending-item" key={item.id}>
                      <span className="pending-indicator" />
                      <span className="pending-copy"><strong>{item.cliente.nome}</strong><small>{dataHora(item.inicio)} · {item.profissional.nome}</small></span>
                      <ArrowRight size={16} />
                    </Link>
                  ))}
                </div>
              ) : <EmptyState title="Tudo em dia" detail="Não há agendamentos pendentes." />}
              {pendentes.length > 6 && <Link className="list-footer-link" to="/app/agendamentos">Ver todos os {pendentes.length} agendamentos</Link>}
            </div>
          </section>
        </>
      )}
    </>
  );
}

function Metric({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value: number; tone: string }) {
  return (
    <article className="metric-card">
      <span className={`metric-icon metric-${tone}`}>{icon}</span>
      <div><span className="metric-label">{label}</span><strong className="metric-value">{value}</strong></div>
      <Clock3 size={15} className="metric-decoration" />
    </article>
  );
}
