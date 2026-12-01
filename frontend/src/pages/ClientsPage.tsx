import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Eye, Pencil, Plus, Search, Trash2, UserRound } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { Modal } from '../components/Modal';
import { EmptyState, Feedback, LoadingState } from '../components/Feedback';
import { clientesApi, type ClienteInput } from '../services/clientes';
import { apiErrorMessage } from '../services/api';
import type { Cliente } from '../types/api';
import { dataCurta } from '../utils/format';

export function ClientsPage() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [busca, setBusca] = useState('');
  const [termo, setTermo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formCliente, setFormCliente] = useState<Cliente | null | undefined>();
  const [detalhe, setDetalhe] = useState<Cliente | null>(null);

  const carregar = useCallback(async (filtro = termo) => {
    setLoading(true);
    setError('');
    try {
      setClientes(await clientesApi.list(filtro));
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setLoading(false);
    }
  }, [termo]);

  useEffect(() => { void carregar(''); }, [carregar]);

  async function pesquisar(event: FormEvent) {
    event.preventDefault();
    setTermo(busca.trim());
    await carregar(busca.trim());
  }

  async function salvar(input: ClienteInput) {
    if (formCliente) {
      await clientesApi.update(formCliente.id, input);
      setSuccess('Cliente atualizado com sucesso.');
    } else {
      await clientesApi.create(input);
      setSuccess('Cliente cadastrado com sucesso.');
    }
    setError('');
    setFormCliente(undefined);
    await carregar(termo);
  }

  async function excluir(cliente: Cliente) {
    if (!window.confirm(`Excluir o cadastro de ${cliente.nome}? O histórico impede a exclusão quando há agendamentos.`)) return;
    try {
      await clientesApi.remove(cliente.id);
      setSuccess('Cliente excluído.');
      setError('');
      await carregar(termo);
    } catch (cause) {
      setError(apiErrorMessage(cause));
    }
  }

  return (
    <>
      <PageHeader
        title="Clientes"
        description="Consulte e mantenha os cadastros da sua unidade."
        action={<button className="button button-primary" onClick={() => setFormCliente(null)}><Plus size={17} />Novo cliente</button>}
      />
      <Feedback error={error} success={success} />

      <section className="surface-card table-card">
        <form className="table-toolbar" onSubmit={pesquisar}>
          <label className="search-field">
            <Search size={17} />
            <input value={busca} onChange={(event) => setBusca(event.target.value)} placeholder="Buscar por nome ou telefone" />
          </label>
          <button className="button button-secondary" type="submit">Buscar</button>
          <span className="toolbar-count">{clientes.length} clientes</span>
        </form>

        {loading ? <LoadingState label="Carregando clientes..." /> : clientes.length ? (
          <div className="table-scroll">
            <table>
              <thead><tr><th>Cliente</th><th>Telefone</th><th>CPF</th><th>Cadastro</th><th className="actions-heading">Ações</th></tr></thead>
              <tbody>
                {clientes.map((cliente) => (
                  <tr key={cliente.id}>
                    <td><div className="person-cell"><span className="table-avatar"><UserRound size={17} /></span><strong>{cliente.nome}</strong></div></td>
                    <td>{cliente.telefone}</td>
                    <td>{cliente.cpf || '—'}</td>
                    <td>{dataCurta(cliente.criadoEm)}</td>
                    <td className="row-actions">
                      <button className="icon-button" onClick={() => setDetalhe(cliente)} title="Ver cadastro" aria-label="Ver cadastro"><Eye size={17} /></button>
                      <button className="icon-button" onClick={() => setFormCliente(cliente)} title="Editar" aria-label="Editar"><Pencil size={16} /></button>
                      <button className="icon-button icon-danger" onClick={() => void excluir(cliente)} title="Excluir" aria-label="Excluir"><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Nenhum cliente encontrado" detail={termo ? 'Tente outra busca ou cadastre um novo cliente.' : 'Cadastre o primeiro cliente desta unidade.'} />}
      </section>

      {formCliente !== undefined && (
        <ClienteForm cliente={formCliente} onClose={() => setFormCliente(undefined)} onSave={salvar} />
      )}
      {detalhe && (
        <Modal title="Dados do cliente" onClose={() => setDetalhe(null)}>
          <div className="detail-list">
            <Detail label="Nome" value={detalhe.nome} />
            <Detail label="Telefone" value={detalhe.telefone} />
            <Detail label="CPF" value={detalhe.cpf || 'Não informado'} />
            <Detail label="Cadastrado em" value={dataCurta(detalhe.criadoEm)} />
          </div>
          <div className="modal-actions"><button className="button button-secondary" onClick={() => setDetalhe(null)}>Fechar</button></div>
        </Modal>
      )}
    </>
  );
}

function ClienteForm({ cliente, onClose, onSave }: {
  cliente: Cliente | null;
  onClose: () => void;
  onSave: (input: ClienteInput) => Promise<void>;
}) {
  const [nome, setNome] = useState(cliente?.nome ?? '');
  const [telefone, setTelefone] = useState(cliente?.telefone ?? '');
  const [cpf, setCpf] = useState(cliente?.cpf ?? '');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!nome.trim()) return setErro('Informe o nome do cliente.');
    if (!/^\d{10,11}$/.test(telefone)) return setErro('Informe o telefone com DDD, somente números (10 ou 11 dígitos).');
    if (cpf && !/^\d{11}$/.test(cpf)) return setErro('O CPF deve conter 11 números.');
    setErro('');
    setSalvando(true);
    try {
      await onSave({ nome: nome.trim(), telefone, ...(cpf ? { cpf } : {}) });
    } catch (cause) {
      setErro(apiErrorMessage(cause));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal title={cliente ? 'Editar cliente' : 'Novo cliente'} onClose={onClose}>
      <form className="form-stack" onSubmit={submit}>
        <Feedback error={erro} />
        <label className="form-field"><span>Nome completo *</span><input autoFocus value={nome} onChange={(event) => setNome(event.target.value)} required maxLength={120} /></label>
        <label className="form-field"><span>Telefone com DDD *</span><input inputMode="numeric" value={telefone} onChange={(event) => setTelefone(event.target.value.replace(/\D/g, '').slice(0, 11))} placeholder="11999999999" required /></label>
        <label className="form-field"><span>CPF <small>opcional</small></span><input inputMode="numeric" value={cpf} onChange={(event) => setCpf(event.target.value.replace(/\D/g, '').slice(0, 11))} placeholder="Somente números" /></label>
        <div className="modal-actions">
          <button className="button button-secondary" type="button" onClick={onClose}>Cancelar</button>
          <button className="button button-primary" type="submit" disabled={salvando}>{salvando ? 'Salvando...' : 'Salvar cliente'}</button>
        </div>
      </form>
    </Modal>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>;
}
