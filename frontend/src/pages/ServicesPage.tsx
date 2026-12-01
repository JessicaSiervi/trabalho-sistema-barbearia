import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Clock3, Pencil, Plus, Scissors, ToggleLeft, ToggleRight, Trash2 } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { EmptyState, Feedback, LoadingState } from '../components/Feedback';
import { servicosApi, type ServicoInput } from '../services/servicos';
import { apiErrorMessage } from '../services/api';
import type { Servico } from '../types/api';
import { moeda } from '../utils/format';

export function ServicesPage() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [filtro, setFiltro] = useState<'todos' | 'ativos'>('todos');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editar, setEditar] = useState<Servico | null | undefined>();

  const carregar = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setServicos(await servicosApi.list(filtro === 'ativos'));
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [filtro]);

  useEffect(() => { void carregar(); }, [carregar]);

  async function salvar(input: ServicoInput) {
    if (editar) {
      await servicosApi.update(editar.id, input);
      setSuccess('Serviço atualizado.');
    } else {
      await servicosApi.create(input);
      setSuccess('Serviço cadastrado.');
    }
    setError('');
    setEditar(undefined);
    await carregar();
  }

  async function alternar(servico: Servico) {
    const novoEstado = !servico.ativo;
    try {
      await servicosApi.update(servico.id, { ativo: novoEstado });
      setSuccess(novoEstado ? 'Serviço ativado.' : 'Serviço desativado.');
      setError('');
      await carregar();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  async function excluir(servico: Servico) {
    if (!window.confirm(`Excluir o serviço “${servico.nome}”? Serviços usados no histórico não podem ser excluídos.`)) return;
    try {
      await servicosApi.remove(servico.id);
      setSuccess('Serviço excluído.');
      setError('');
      await carregar();
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  return (
    <>
      <PageHeader
        title="Serviços"
        description="Configure os serviços, preços e duração oferecidos pela unidade."
        action={<button className="button button-primary" onClick={() => setEditar(null)}><Plus size={17} />Novo serviço</button>}
      />
      <Feedback error={error} success={success} />

      <section className="surface-card table-card">
        <div className="table-toolbar">
          <label className="filter-field"><span>Exibir</span>
            <select value={filtro} onChange={(event) => setFiltro(event.target.value as 'todos' | 'ativos')}>
              <option value="todos">Todos os serviços</option><option value="ativos">Somente ativos</option>
            </select>
          </label>
          <span className="toolbar-count">{servicos.length} serviços</span>
        </div>
        {loading ? <LoadingState label="Carregando serviços..." /> : servicos.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Serviço</th><th>Duração</th><th>Preço</th><th>Situação</th><th className="actions-heading">Ações</th></tr></thead>
              <tbody>
                {servicos.map((servico) => (
                  <tr key={servico.id}>
                    <td><div className="service-cell"><span className="table-avatar"><Scissors size={17} /></span><span><strong>{servico.nome}</strong><small>{servico.descricao || 'Sem descrição'}</small></span></div></td>
                    <td><span className="duration-cell"><Clock3 size={15} />{servico.duracaoMin} min</span></td>
                    <td><strong className="price-cell">{moeda(servico.preco)}</strong></td>
                    <td><span className={`simple-state ${servico.ativo ? 'simple-state-active' : 'simple-state-inactive'}`}>{servico.ativo ? 'Ativo' : 'Inativo'}</span></td>
                    <td className="row-actions">
                      <button className="icon-button" onClick={() => setEditar(servico)} title="Editar" aria-label="Editar"><Pencil size={16} /></button>
                      <button className="icon-button" onClick={() => void alternar(servico)} title={servico.ativo ? 'Desativar' : 'Ativar'} aria-label={servico.ativo ? 'Desativar' : 'Ativar'}>
                        {servico.ativo ? <ToggleRight size={19} /> : <ToggleLeft size={19} />}
                      </button>
                      <button className="icon-button icon-danger" onClick={() => void excluir(servico)} title="Excluir" aria-label="Excluir"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Nenhum serviço encontrado" detail="Cadastre os serviços da unidade para agilizar os agendamentos." />}
      </section>

      {editar !== undefined && <ServicoForm servico={editar} onClose={() => setEditar(undefined)} onSave={salvar} />}
    </>
  );
}

function ServicoForm({ servico, onClose, onSave }: {
  servico: Servico | null;
  onClose: () => void;
  onSave: (input: ServicoInput) => Promise<void>;
}) {
  const [nome, setNome] = useState(servico?.nome ?? '');
  const [descricao, setDescricao] = useState(servico?.descricao ?? '');
  const [preco, setPreco] = useState(servico ? String(servico.preco) : '');
  const [duracaoMin, setDuracaoMin] = useState(servico ? String(servico.duracaoMin) : '');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const valor = Number(preco.replace(',', '.'));
    const duracao = Number(duracaoMin);
    if (!nome.trim()) return setErro('Informe o nome do serviço.');
    if (!Number.isFinite(valor) || valor <= 0) return setErro('Informe um preço maior que zero.');
    if (!Number.isInteger(duracao) || duracao < 5) return setErro('A duração mínima é de 5 minutos.');
    setErro('');
    setSalvando(true);
    try {
      await onSave({ nome: nome.trim(), descricao: descricao.trim() || undefined, preco: valor, duracaoMin: duracao });
    } catch (cause) {
      setErro(apiErrorMessage(cause));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal title={servico ? 'Editar serviço' : 'Novo serviço'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <Feedback error={erro} />
        <label className="form-field"><span>Nome do serviço *</span><input autoFocus required value={nome} onChange={(event) => setNome(event.target.value)} maxLength={120} /></label>
        <label className="form-field"><span>Descrição</span><textarea rows={3} value={descricao} onChange={(event) => setDescricao(event.target.value)} maxLength={191} /></label>
        <div className="form-grid">
          <label className="form-field"><span>Preço (R$) *</span><input inputMode="decimal" value={preco} onChange={(event) => setPreco(event.target.value)} placeholder="45,00" required /></label>
          <label className="form-field"><span>Duração (min) *</span><input type="number" min={5} step={1} value={duracaoMin} onChange={(event) => setDuracaoMin(event.target.value)} required /></label>
        </div>
        <div className="modal-actions">
          <button type="button" className="button button-secondary" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button button-primary" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar serviço'}</button>
        </div>
      </form>
    </Modal>
  );
}
