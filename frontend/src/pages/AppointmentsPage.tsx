import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { CalendarDays, Check, CircleAlert, Clock3, Eye, Filter, Plus, Search, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { EmptyState, Feedback, LoadingState } from '../components/Feedback';
import { StatusBadge } from '../components/StatusBadge';
import { agendamentosApi } from '../services/agendamentos';
import type { AgendamentoInput, CriarAgendamentoInput } from '../services/agendamentos';
import { clientesApi } from '../services/clientes';
import { profissionaisApi } from '../services/profissionais';
import { servicosApi } from '../services/servicos';
import { apiErrorMessage } from '../services/api';
import type { Agendamento, AgendamentoFilters, Cliente, Profissional, Servico, StatusAgendamento } from '../types/api';
import { dataHora, hora, moeda } from '../utils/format';

interface FilterForm {
  dataInicio: string;
  dataFim: string;
  status: string;
  clienteId: string;
  profissionalId: string;
}

const EMPTY_FILTER: FilterForm = { dataInicio: '', dataFim: '', status: '', clienteId: '', profissionalId: '' };

export function AppointmentsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [filtros, setFiltros] = useState<FilterForm>(EMPTY_FILTER);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formAberto, setFormAberto] = useState<Agendamento | null | undefined>();
  const [detalhe, setDetalhe] = useState<Agendamento | null>(null);
  const [carregandoDetalhe, setCarregandoDetalhe] = useState(false);

  const carregar = useCallback(async (criterios: AgendamentoFilters = {}) => {
    setLoading(true);
    setError('');
    try {
      setAgendamentos(await agendamentosApi.list(criterios));
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.all([clientesApi.list(), profissionaisApi.list()])
      .then(([listaClientes, listaProfissionais]) => {
        setClientes(listaClientes);
        setProfissionais(listaProfissionais);
      })
      .catch((cause: unknown) => setError(apiErrorMessage(cause)));
    void carregar();
  }, [carregar]);

  useEffect(() => {
    if (!id) {
      setDetalhe(null);
      return;
    }
    let ativo = true;
    setCarregandoDetalhe(true);
    agendamentosApi.get(Number(id))
      .then((item) => { if (ativo) setDetalhe(item); })
      .catch((cause: unknown) => { if (ativo) setError(apiErrorMessage(cause)); })
      .finally(() => { if (ativo) setCarregandoDetalhe(false); });
    return () => { ativo = false; };
  }, [id]);

  async function pesquisar(event: FormEvent) {
    event.preventDefault();
    if (filtros.dataInicio && filtros.dataFim && filtros.dataInicio > filtros.dataFim) {
      setError('A data inicial deve ser anterior ou igual à data final.');
      return;
    }
    setError('');
    const query: AgendamentoFilters = {
      ...(filtros.dataInicio ? { dataInicio: filtros.dataInicio } : {}),
      ...(filtros.dataFim ? { dataFim: filtros.dataFim } : {}),
      ...(filtros.status ? { status: filtros.status as StatusAgendamento } : {}),
      ...(filtros.clienteId ? { clienteId: Number(filtros.clienteId) } : {}),
      ...(filtros.profissionalId ? { profissionalId: Number(filtros.profissionalId) } : {}),
    };
    await carregar(query);
  }

  async function salvar(input: AgendamentoInput, editing: boolean) {
    if (editing && formAberto) {
      await agendamentosApi.update(formAberto.id, input);
      setSuccess('Agendamento atualizado.');
    } else {
      if (!input.servicoIds?.length) throw new Error('Selecione ao menos um serviço.');
      const novoAgendamento: CriarAgendamentoInput = { ...input, servicoIds: input.servicoIds };
      await agendamentosApi.create(novoAgendamento);
      setSuccess('Agendamento criado.');
    }
    setError('');
    setFormAberto(undefined);
    await carregar();
  }

  async function atualizarStatus(item: Agendamento, status: Exclude<StatusAgendamento, 'AGENDADO'>) {
    const nomes = { CONCLUIDO: 'finalizar este atendimento', CANCELADO: 'cancelar este horário', FALTOU: 'registrar a falta' };
    if (!window.confirm(`Confirmar ${nomes[status]}? Esta alteração é final.`)) return;
    try {
      const atualizado = status === 'CANCELADO'
        ? await agendamentosApi.cancel(item.id)
        : await agendamentosApi.updateStatus(item.id, status);
      setDetalhe(atualizado);
      setSuccess(status === 'CONCLUIDO' ? 'Atendimento finalizado.' : status === 'CANCELADO' ? 'Agendamento cancelado.' : 'Falta registrada.');
      setError('');
      await carregar();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  function fecharDetalhe() {
    setDetalhe(null);
    navigate('/app/agendamentos');
  }

  return (
    <>
      <PageHeader
        title="Agendamentos"
        description="Consulte a agenda, verifique disponibilidade e atualize os atendimentos."
        action={<button className="button button-primary" onClick={() => setFormAberto(null)}><Plus size={17} />Novo agendamento</button>}
      />
      <Feedback error={error} success={success} />

      <section className="surface-card table-card">
        <form className="appointment-filters" onSubmit={pesquisar}>
          <div className="filters-heading"><Filter size={16} /><strong>Filtros</strong></div>
          <label className="filter-field"><span>De</span><input type="date" value={filtros.dataInicio} onChange={(event) => setFiltros({ ...filtros, dataInicio: event.target.value })} /></label>
          <label className="filter-field"><span>Até</span><input type="date" value={filtros.dataFim} onChange={(event) => setFiltros({ ...filtros, dataFim: event.target.value })} /></label>
          <label className="filter-field"><span>Status</span>
            <select value={filtros.status} onChange={(event) => setFiltros({ ...filtros, status: event.target.value })}>
              <option value="">Todos</option><option value="AGENDADO">Pendente</option><option value="CONCLUIDO">Concluído</option><option value="CANCELADO">Cancelado</option><option value="FALTOU">Não compareceu</option>
            </select>
          </label>
          <label className="filter-field"><span>Cliente</span>
            <select value={filtros.clienteId} onChange={(event) => setFiltros({ ...filtros, clienteId: event.target.value })}>
              <option value="">Todos</option>{clientes.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.nome}</option>)}
            </select>
          </label>
          <label className="filter-field"><span>Profissional</span>
            <select value={filtros.profissionalId} onChange={(event) => setFiltros({ ...filtros, profissionalId: event.target.value })}>
              <option value="">Todos</option>{profissionais.map((profissional) => <option key={profissional.id} value={profissional.id}>{profissional.nome}</option>)}
            </select>
          </label>
          <button className="button button-secondary filter-submit" type="submit"><Search size={16} />Filtrar</button>
        </form>

        {loading ? <LoadingState label="Carregando agenda..." /> : agendamentos.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Data e horário</th><th>Cliente</th><th>Profissional</th><th>Serviços</th><th>Status</th><th className="actions-heading">Ações</th></tr></thead>
              <tbody>
                {agendamentos.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{dataHora(item.inicio)}</strong><small className="table-subtext">até {hora(item.fim)}</small></td>
                    <td>{item.cliente.nome}</td><td>{item.profissional.nome}</td>
                    <td>{item.servicos.map((servico) => servico.nomeCobrado).join(', ')}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td className="row-actions">
                      <Link className="icon-button" to={`/app/agendamentos/${item.id}`} title="Detalhes" aria-label="Detalhes"><Eye size={17} /></Link>
                      {item.status === 'AGENDADO' && <button className="icon-button" onClick={() => setFormAberto(item)} title="Editar" aria-label="Editar"><CalendarDays size={16} /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Nenhum agendamento encontrado" detail="Ajuste os filtros ou crie um novo agendamento." />}
      </section>

      {formAberto !== undefined && (
        <AgendamentoForm
          item={formAberto}
          clientes={clientes}
          profissionais={profissionais}
          onClose={() => setFormAberto(undefined)}
          onSave={salvar}
        />
      )}
      {id && (
        <Modal title="Detalhes do agendamento" onClose={fecharDetalhe} wide>
          {carregandoDetalhe ? <LoadingState label="Carregando detalhes..." /> : detalhe ? (
            <DetalheAgendamento item={detalhe} onEdit={() => { setFormAberto(detalhe); fecharDetalhe(); }}
              onStatus={(status) => void atualizarStatus(detalhe, status)} />
          ) : !error && <EmptyState title="Agendamento não encontrado" />}
          <div className="modal-actions"><button className="button button-secondary" onClick={fecharDetalhe}>Fechar</button></div>
        </Modal>
      )}
    </>
  );
}

function DetalheAgendamento({ item, onEdit, onStatus }: {
  item: Agendamento;
  onEdit: () => void;
  onStatus: (status: Exclude<StatusAgendamento, 'AGENDADO'>) => void;
}) {
  const total = item.servicos.reduce((soma, servico) => soma + servico.precoCobrado, 0);
  const duracao = item.servicos.reduce((soma, servico) => soma + servico.duracaoCobrada, 0);

  return (
    <div className="appointment-detail">
      <div className="detail-summary">
        <div><span>Data e horário</span><strong>{dataHora(item.inicio)} – {hora(item.fim)}</strong></div>
        <StatusBadge status={item.status} />
      </div>
      <div className="detail-grid">
        <div><span>Cliente</span><strong>{item.cliente.nome}</strong><small>{item.cliente.telefone}</small></div>
        <div><span>Profissional</span><strong>{item.profissional.nome}</strong></div>
      </div>
      <div className="detail-services">
        <strong>Serviços contratados</strong>
        {item.servicos.map((servico) => (
          <div className="detail-service-row" key={servico.servicoId}>
            <span>{servico.nomeCobrado}<small>{servico.duracaoCobrada} min</small></span><strong>{moeda(servico.precoCobrado)}</strong>
          </div>
        ))}
        <div className="detail-total"><span>{duracao} min no total</span><strong>{moeda(total)}</strong></div>
      </div>
      {item.status === 'AGENDADO' && (
        <div className="status-actions">
          <button className="button button-secondary" onClick={onEdit}><CalendarDays size={16} />Editar</button>
          <button className="button button-success" onClick={() => onStatus('CONCLUIDO')}><Check size={16} />Concluir</button>
          <button className="button button-warning" onClick={() => onStatus('FALTOU')}><CircleAlert size={16} />Registrar falta</button>
          <button className="button button-danger" onClick={() => onStatus('CANCELADO')}><X size={16} />Cancelar</button>
        </div>
      )}
    </div>
  );
}

function AgendamentoForm({ item, clientes, profissionais, onClose, onSave }: {
  item: Agendamento | null;
  clientes: Cliente[];
  profissionais: Profissional[];
  onClose: () => void;
  onSave: (input: AgendamentoInput, editing: boolean) => Promise<void>;
}) {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [clienteId, setClienteId] = useState(item ? String(item.clienteId) : '');
  const [profissionalId, setProfissionalId] = useState(item ? String(item.profissionalId) : '');
  const [selecionados, setSelecionados] = useState<number[]>(item?.servicos.map((servico) => servico.servicoId) ?? []);
  const [data, setData] = useState(item ? dataInput(item.inicio) : dataFuturaInput());
  const [slots, setSlots] = useState<string[]>([]);
  const [slot, setSlot] = useState(item?.inicio ?? '');
  const [duracaoDisponivel, setDuracaoDisponivel] = useState<number | null>(null);
  const [carregandoServicos, setCarregandoServicos] = useState(true);
  const [erroServicos, setErroServicos] = useState('');
  const [carregandoSlots, setCarregandoSlots] = useState(false);
  const [erroDisponibilidade, setErroDisponibilidade] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const serviceKey = selecionados.join(',');

  const carregarServicos = useCallback(async () => {
    setCarregandoServicos(true);
    setErroServicos('');
    try {
      setServicos(await servicosApi.list());
    } catch (cause) {
      setErroServicos(apiErrorMessage(cause));
    } finally {
      setCarregandoServicos(false);
    }
  }, []);

  useEffect(() => {
    void carregarServicos();
  }, [carregarServicos]);

  useEffect(() => {
    if (!profissionalId || !data || !selecionados.length) {
      setSlots([]);
      setDuracaoDisponivel(null);
      setErroDisponibilidade('');
      return;
    }
    let atual = true;
    setCarregandoSlots(true);
    setErroDisponibilidade('');
    agendamentosApi.availability(Number(profissionalId), data, selecionados)
      .then((result) => {
        if (!atual) return;
        setSlots(result.horarios);
        setDuracaoDisponivel(result.duracaoMin);
      })
      .catch((cause: unknown) => {
        if (!atual) return;
        setSlots([]);
        setDuracaoDisponivel(null);
        setErroDisponibilidade(apiErrorMessage(cause));
      })
      .finally(() => { if (atual) setCarregandoSlots(false); });
    return () => { atual = false; };
  }, [profissionalId, data, serviceKey]);

  const servicosSelecionados = useMemo(
    () => servicos.filter((servico) => selecionados.includes(servico.id)),
    [servicos, serviceKey],
  );
  const total = servicosSelecionados.reduce((soma, servico) => soma + servico.preco, 0);
  const duracao = duracaoDisponivel ?? servicosSelecionados.reduce((soma, servico) => soma + servico.duracaoMin, 0);
  const horarios = [...slots];
  if (item && dataInput(item.inicio) === data && !horarios.includes(item.inicio)) horarios.unshift(item.inicio);

  function alternarServico(servico: Servico) {
    setSelecionados((atuais) => {
      const atualizados = atuais.includes(servico.id)
        ? atuais.filter((id) => id !== servico.id)
        : [...atuais, servico.id];
      return atualizados;
    });
    setSlot('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!clienteId) return setErro('Selecione um cliente.');
    if (!profissionalId) return setErro('Selecione um profissional.');
    if (!selecionados.length) return setErro('Selecione ao menos um serviço.');
    if (!slot) return setErro('Consulte e selecione um horário disponível.');
    setErro('');
    setSalvando(true);
    try {
      const servicosMudaram = item && (
        selecionados.length !== item.servicos.length ||
        item.servicos.some((servico) => !selecionados.includes(servico.servicoId))
      );
      await onSave({
        clienteId: Number(clienteId),
        profissionalId: Number(profissionalId),
        inicio: new Date(slot).toISOString(),
        ...(!item || servicosMudaram ? { servicoIds: selecionados } : {}),
      }, Boolean(item));
    } catch (cause) {
      setErro(apiErrorMessage(cause));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal title={item ? 'Editar agendamento' : 'Novo agendamento'} onClose={onClose} wide>
      <form className="form-stack" onSubmit={submit}>
        <Feedback error={erro} />
        <div className="form-grid">
          <label className="form-field"><span>Cliente *</span>
            <select value={clienteId} onChange={(event) => setClienteId(event.target.value)} required>
              <option value="">Selecione o cliente</option>{clientes.map((cliente) => <option key={cliente.id} value={cliente.id}>{cliente.nome} · {cliente.telefone}</option>)}
            </select>
          </label>
          <label className="form-field"><span>Profissional *</span>
            <select value={profissionalId} onChange={(event) => { setProfissionalId(event.target.value); setSlot(''); }} required>
              <option value="">Selecione o profissional</option>{profissionais.filter((profissional) => profissional.ativo).map((profissional) => <option key={profissional.id} value={profissional.id}>{profissional.nome}</option>)}
            </select>
          </label>
        </div>

        <fieldset className="service-picker">
          <legend>Serviços *</legend>
          {carregandoServicos ? <LoadingState label="Carregando serviços..." /> : servicos.length ? (
            <div className="service-option-grid">
              {servicos.map((servico) => (
                <label key={servico.id} className={`service-option${selecionados.includes(servico.id) ? ' service-option-selected' : ''}${!servico.ativo ? ' service-option-disabled' : ''}`}>
                  <input type="checkbox" checked={selecionados.includes(servico.id)} disabled={!servico.ativo && !selecionados.includes(servico.id)} onChange={() => alternarServico(servico)} />
                  <span className="service-option-copy"><strong>{servico.nome}</strong><small>{servico.duracaoMin} min · {moeda(servico.preco)}{!servico.ativo ? ' · inativo' : ''}</small></span>
                </label>
              ))}
            </div>
          ) : erroServicos ? (
            <div className="service-load-error">
              <Feedback error={erroServicos} />
              <button className="button button-secondary" type="button" onClick={() => void carregarServicos()}>Tentar novamente</button>
            </div>
          ) : <EmptyState title="Nenhum serviço cadastrado" detail="Cadastre um serviço antes de criar o agendamento." />}
        </fieldset>

        <div className="form-grid form-grid-slot">
          <label className="form-field"><span>Data *</span><input type="date" min={dataFuturaInput()} value={data} onChange={(event) => { setData(event.target.value); setSlot(''); }} required /></label>
          <label className="form-field"><span>Horário disponível *</span>
            <select value={slot} onChange={(event) => setSlot(event.target.value)} disabled={!data || !profissionalId || !selecionados.length || carregandoSlots} required>
              <option value="">{carregandoSlots ? 'Consultando disponibilidade...' : 'Selecione um horário'}</option>
              {horarios.map((horario) => <option key={horario} value={horario}>{hora(horario)}{item?.inicio === horario ? ' · horário atual' : ''}</option>)}
            </select>
          </label>
        </div>
        {erroDisponibilidade && <Feedback error={erroDisponibilidade} />}
        {profissionalId && data && selecionados.length > 0 && !carregandoSlots && !erroDisponibilidade && horarios.length === 0 && (
          <p className="inline-hint"><Clock3 size={15} />Nenhum horário disponível para a seleção informada.</p>
        )}

        <div className="appointment-total">
          <span><small>Duração estimada</small><strong>{duracao} min</strong></span>
          <span><small>Valor dos serviços</small><strong>{moeda(total)}</strong></span>
        </div>
        <p className="form-hint">A disponibilidade é consultada na API. O horário só é confirmado após a gravação.</p>

        <div className="modal-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button button-primary" disabled={salvando || carregandoServicos || carregandoSlots}>
            {salvando ? 'Salvando...' : item ? 'Salvar alterações' : 'Confirmar agendamento'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function dataFuturaInput() {
  const data = new Date();
  data.setDate(data.getDate() + 1);
  return dataInput(data.toISOString());
}

function dataInput(value: string) {
  const date = new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
