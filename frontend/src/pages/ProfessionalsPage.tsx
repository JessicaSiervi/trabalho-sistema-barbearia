import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { History, Pencil, Plus, ToggleLeft, ToggleRight, Trash2, UserRoundCog } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { EmptyState, Feedback, LoadingState } from '../components/Feedback';
import { profissionaisApi } from '../services/profissionais';
import { apiErrorMessage } from '../services/api';
import type { Agendamento, Profissional } from '../types/api';
import { dataHora } from '../utils/format';
import { StatusBadge } from '../components/StatusBadge';

export function ProfessionalsPage() {
  const [profissionais, setProfissionais] = useState<Profissional[]>([]);
  const [filtro, setFiltro] = useState<'todos' | 'ativos'>('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editar, setEditar] = useState<Profissional | null | undefined>();
  const [historicoProfissional, setHistoricoProfissional] = useState<Profissional | null>(null);
  const [historico, setHistorico] = useState<Agendamento[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);

  const carregar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setProfissionais(await profissionaisApi.list(filtro === 'ativos'));
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [filtro]);

  useEffect(() => { void carregar(); }, [carregar]);

  async function salvar(nome: string) {
    if (editar) {
      await profissionaisApi.update(editar.id, { nome });
      setSuccess('Profissional atualizado.');
    } else {
      await profissionaisApi.create(nome);
      setSuccess('Profissional cadastrado.');
    }
    setEditar(undefined);
    setError('');
    await carregar();
  }

  async function alternar(profissional: Profissional) {
    const novoEstado = !profissional.ativo;
    if (!novoEstado && !window.confirm(`Desativar ${profissional.nome}? O histórico será mantido.`)) return;
    try {
      await profissionaisApi.update(profissional.id, { ativo: novoEstado });
      setSuccess(novoEstado ? 'Profissional ativado.' : 'Profissional desativado.');
      await carregar();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  async function excluir(profissional: Profissional) {
    if (!window.confirm(`Excluir ${profissional.nome}? O back-end não permite excluir quem possui histórico.`)) return;
    try {
      await profissionaisApi.remove(profissional.id);
      setSuccess('Profissional excluído.');
      await carregar();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  async function abrirHistorico(profissional: Profissional) {
    setHistoricoProfissional(profissional);
    setHistorico([]);
    setCarregandoHistorico(true);
    try {
      setHistorico(await profissionaisApi.history(profissional.id));
      setError('');
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setCarregandoHistorico(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Profissionais"
        description="Gerencie a equipe e consulte o histórico de atendimentos."
        action={<button className="button button-primary" onClick={() => setEditar(null)}><Plus size={17} />Novo profissional</button>}
      />
      <Feedback error={error} success={success} />

      <section className="surface-card table-card">
        <div className="table-toolbar">
          <label className="filter-field"><span>Exibir</span>
            <select value={filtro} onChange={(event) => setFiltro(event.target.value as 'todos' | 'ativos')}>
              <option value="todos">Todos os profissionais</option><option value="ativos">Somente ativos</option>
            </select>
          </label>
          <span className="toolbar-count">{profissionais.length} profissionais</span>
        </div>
        {loading ? <LoadingState label="Carregando profissionais..." /> : profissionais.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Profissional</th><th>Situação</th><th>Agenda</th><th className="actions-heading">Ações</th></tr></thead>
              <tbody>
                {profissionais.map((profissional) => (
                  <tr key={profissional.id}>
                    <td><div className="person-cell"><span className="table-avatar"><UserRoundCog size={17} /></span><strong>{profissional.nome}</strong></div></td>
                    <td><span className={`simple-state ${profissional.ativo ? 'simple-state-active' : 'simple-state-inactive'}`}>{profissional.ativo ? 'Ativo' : 'Inativo'}</span></td>
                    <td><button className="text-button" onClick={() => void abrirHistorico(profissional)}><History size={15} />Ver histórico</button></td>
                    <td className="row-actions">
                      <button className="icon-button" onClick={() => setEditar(profissional)} title="Editar" aria-label="Editar"><Pencil size={16} /></button>
                      <button className="icon-button" onClick={() => void alternar(profissional)} title={profissional.ativo ? 'Desativar' : 'Ativar'} aria-label={profissional.ativo ? 'Desativar' : 'Ativar'}>
                        {profissional.ativo ? <ToggleRight size={19} /> : <ToggleLeft size={19} />}
                      </button>
                      <button className="icon-button icon-danger" onClick={() => void excluir(profissional)} title="Excluir" aria-label="Excluir"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Nenhum profissional encontrado" detail="Cadastre os profissionais desta unidade." />}
      </section>

      {editar !== undefined && <ProfissionalForm profissional={editar} onClose={() => setEditar(undefined)} onSave={salvar} />}
      {historicoProfissional && (
        <Modal title={`Histórico · ${historicoProfissional.nome}`} onClose={() => setHistoricoProfissional(null)} wide>
          {carregandoHistorico ? <LoadingState label="Buscando atendimentos..." /> : historico.length ? (
            <div className="table-scroll modal-table">
              <table>
                <thead><tr><th>Data e horário</th><th>Cliente</th><th>Serviços</th><th>Situação</th></tr></thead>
                <tbody>{historico.map((item) => (
                  <tr key={item.id}>
                    <td>{dataHora(item.inicio)}</td><td>{item.cliente.nome}</td>
                    <td>{item.servicos.map((servico) => servico.nomeCobrado).join(', ')}</td>
                    <td><StatusBadge status={item.status} /></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          ) : <EmptyState title="Nenhum atendimento no histórico" />}
          <div className="modal-actions"><button className="button button-secondary" onClick={() => setHistoricoProfissional(null)}>Fechar</button></div>
        </Modal>
      )}
    </>
  );
}

function ProfissionalForm({ profissional, onClose, onSave }: {
  profissional: Profissional | null;
  onClose: () => void;
  onSave: (nome: string) => Promise<void>;
}) {
  const [nome, setNome] = useState(profissional?.nome ?? '');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome do profissional.');
    setErro('');
    setSalvando(true);
    try {
      await onSave(nome.trim());
    } catch (cause) {
      setErro(apiErrorMessage(cause));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal title={profissional ? 'Editar profissional' : 'Novo profissional'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <Feedback error={erro} />
        <label className="form-field"><span>Nome *</span><input autoFocus required value={nome} onChange={(event) => setNome(event.target.value)} maxLength={120} /></label>
        <p className="form-hint">Profissionais com histórico devem ser desativados, não excluídos.</p>
        <div className="modal-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>Cancelar</button>
          <button className="button button-primary" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar profissional'}</button>
        </div>
      </form>
    </Modal>
  );
}
