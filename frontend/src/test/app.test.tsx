import { AxiosError, AxiosHeaders, type AxiosAdapter } from 'axios';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { api, apiErrorMessage } from '../services/api';
import { agendamentosApi } from '../services/agendamentos';
import { clientesApi } from '../services/clientes';
import { empresasApi } from '../services/empresas';
import { profissionaisApi } from '../services/profissionais';
import { servicosApi } from '../services/servicos';
import type {
  Agendamento,
  Cliente,
  Empresa,
  Profissional,
  ResumoAgenda,
  Servico,
} from '../types/api';

vi.mock('../services/agendamentos', () => ({
  agendamentosApi: {
    list: vi.fn(),
    get: vi.fn(),
    summary: vi.fn(),
    availability: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    cancel: vi.fn(),
  },
}));

vi.mock('../services/clientes', () => ({
  clientesApi: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('../services/empresas', () => ({
  empresasApi: { list: vi.fn() },
}));

vi.mock('../services/profissionais', () => ({
  profissionaisApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    history: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('../services/servicos', () => ({
  servicosApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));

const empresaA: Empresa = {
  id: 1,
  nome: 'Barbearia Central de Teste',
  cnpj: '11222333000144',
  telefone: null,
  endereco: 'Endereço fictício A',
  ativa: true,
};

const empresaB: Empresa = {
  ...empresaA,
  id: 2,
  nome: 'Barbearia Jardim de Teste',
  cnpj: '44555666000177',
  endereco: 'Endereço fictício B',
};

const cliente: Cliente = {
  id: 11,
  nome: 'Cliente Demonstração',
  telefone: '31912345678',
  cpf: null,
  criadoEm: '2026-01-02T10:00:00.000Z',
};

const profissional: Profissional = {
  id: 21,
  nome: 'Profissional Demonstração',
  ativo: true,
};

const profissionalInativo: Profissional = {
  ...profissional,
  ativo: false,
};

const servicoBarba: Servico = {
  id: 31,
  nome: 'Barba',
  descricao: 'Serviço de demonstração',
  preco: 25,
  duracaoMin: 25,
  ativo: true,
};

const servicoCorte: Servico = {
  ...servicoBarba,
  id: 32,
  nome: 'Corte',
  preco: 35,
  duracaoMin: 30,
};

const agendamento: Agendamento = {
  id: 41,
  inicio: '2026-12-10T10:00:00.000Z',
  fim: '2026-12-10T10:25:00.000Z',
  status: 'AGENDADO',
  clienteId: cliente.id,
  profissionalId: profissional.id,
  cliente: { id: cliente.id, nome: cliente.nome, telefone: cliente.telefone },
  profissional: { id: profissional.id, nome: profissional.nome, ativo: true },
  servicos: [{
    servicoId: servicoBarba.id,
    precoCobrado: servicoBarba.preco,
    nomeCobrado: servicoBarba.nome,
    duracaoCobrada: servicoBarba.duracaoMin,
    servico: {
      id: servicoBarba.id,
      nome: servicoBarba.nome,
      preco: servicoBarba.preco,
      duracaoMin: servicoBarba.duracaoMin,
      ativo: true,
    },
  }],
};

const resumo: ResumoAgenda = {
  doDia: 3,
  pendentes: 2,
  concluidos: 4,
  cancelados: 1,
  clientes: 8,
  profissionais: 2,
  proximos: [agendamento],
};

const appointmentSlot = (() => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(10, 0, 0, 0);
  return date.toISOString();
})();

function selecionarEmpresa(empresa = empresaA) {
  window.localStorage.setItem('barbearia.empresa', JSON.stringify(empresa));
}

function renderApp(path: string) {
  window.history.replaceState({}, '', path);
  return render(<App />);
}

function erroHttp(status: number, message: string) {
  const config = { headers: new AxiosHeaders() };
  const response = {
    data: { message },
    status,
    statusText: status === 409 ? 'Conflict' : 'Bad Request',
    headers: new AxiosHeaders(),
    config,
  };
  return new AxiosError(message, undefined, config, undefined, response);
}

function definirRespostasPadrao() {
  vi.mocked(empresasApi.list).mockResolvedValue([empresaA, empresaB]);
  vi.mocked(agendamentosApi.list).mockResolvedValue([]);
  vi.mocked(agendamentosApi.get).mockResolvedValue(agendamento);
  vi.mocked(agendamentosApi.summary).mockResolvedValue(resumo);
  vi.mocked(agendamentosApi.availability).mockResolvedValue({
    duracaoMin: servicoBarba.duracaoMin + servicoCorte.duracaoMin,
    horarios: [appointmentSlot],
  });
  vi.mocked(agendamentosApi.create).mockResolvedValue(agendamento);
  vi.mocked(agendamentosApi.update).mockResolvedValue(agendamento);
  vi.mocked(agendamentosApi.updateStatus).mockResolvedValue({ ...agendamento, status: 'CONCLUIDO' });
  vi.mocked(agendamentosApi.cancel).mockResolvedValue({ ...agendamento, status: 'CANCELADO' });
  vi.mocked(clientesApi.list).mockResolvedValue([cliente]);
  vi.mocked(clientesApi.get).mockResolvedValue(cliente);
  vi.mocked(clientesApi.create).mockResolvedValue(cliente);
  vi.mocked(clientesApi.update).mockResolvedValue({ ...cliente, nome: 'Cliente Editado' });
  vi.mocked(clientesApi.remove).mockResolvedValue(undefined);
  vi.mocked(profissionaisApi.list).mockResolvedValue([profissional]);
  vi.mocked(profissionaisApi.create).mockResolvedValue(profissional);
  vi.mocked(profissionaisApi.update).mockResolvedValue(profissional);
  vi.mocked(profissionaisApi.history).mockResolvedValue([]);
  vi.mocked(profissionaisApi.remove).mockResolvedValue(undefined);
  vi.mocked(servicosApi.list).mockResolvedValue([servicoBarba, servicoCorte]);
  vi.mocked(servicosApi.create).mockResolvedValue(servicoBarba);
  vi.mocked(servicosApi.update).mockResolvedValue(servicoCorte);
  vi.mocked(servicosApi.remove).mockResolvedValue(undefined);
}

beforeEach(() => {
  definirRespostasPadrao();
});

describe('seleção da empresa e navegação', () => {
  it('carrega empresas da API, persiste a escolha e abre o dashboard', async () => {
    const user = userEvent.setup();
    renderApp('/');

    await user.click(await screen.findByRole('button', { name: /Barbearia Central de Teste/ }));

    expect(JSON.parse(window.localStorage.getItem('barbearia.empresa') ?? 'null')).toEqual(empresaA);
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(await screen.findByText('3', { selector: '.metric-value' })).toBeInTheDocument();
    expect(empresasApi.list).toHaveBeenCalledOnce();
    expect(agendamentosApi.summary).toHaveBeenCalledOnce();
  });

  it('restaura a empresa persistida ao abrir o sistema novamente', async () => {
    selecionarEmpresa(empresaB);

    renderApp('/');

    expect(await screen.findByText(empresaB.nome, { selector: '.topbar-company strong' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(empresasApi.list).not.toHaveBeenCalled();
  });

  it('troca de empresa, remove a escolha anterior e retorna à seleção', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/dashboard');

    await user.click(screen.getByRole('button', { name: 'Trocar de empresa' }));

    expect(await screen.findByRole('heading', { name: 'Qual unidade você vai operar?' })).toBeInTheDocument();
    expect(window.localStorage.getItem('barbearia.empresa')).toBeNull();
    expect(await screen.findByRole('button', { name: /Barbearia Jardim de Teste/ })).toBeInTheDocument();
  });

  it('abre e fecha o menu mobile e fecha o menu após navegar', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/dashboard');

    const sidebar = screen.getByRole('complementary');
    await user.click(screen.getByRole('button', { name: 'Abrir menu' }));
    expect(sidebar).toHaveClass('sidebar-open');
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'true');

    await user.keyboard('{Escape}');
    expect(sidebar).not.toHaveClass('sidebar-open');
    expect(screen.getByRole('button', { name: 'Abrir menu' })).toHaveAttribute('aria-expanded', 'false');

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }));
    await user.click(screen.getAllByRole('button', { name: 'Fechar menu' })[0]);
    expect(sidebar).not.toHaveClass('sidebar-open');

    await user.click(screen.getByRole('button', { name: 'Abrir menu' }));
    await user.click(screen.getByRole('link', { name: 'Clientes' }));
    expect(await screen.findByRole('heading', { name: 'Clientes' })).toBeInTheDocument();
    expect(sidebar).not.toHaveClass('sidebar-open');

    await user.click(screen.getByRole('link', { name: 'Profissionais' }));
    expect(await screen.findByRole('heading', { name: 'Profissionais' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Serviços' }));
    expect(await screen.findByRole('heading', { name: 'Serviços' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Agendamentos' }));
    expect(await screen.findByRole('heading', { name: 'Agendamentos' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Dashboard' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
  });
});

describe('dashboard e clientes', () => {
  it('carrega indicadores e próximos horários do dashboard', async () => {
    selecionarEmpresa();
    renderApp('/app/dashboard');

    expect(await screen.findByText('Pendentes')).toBeInTheDocument();
    expect(screen.getByText('8', { selector: '.summary-note strong' })).toBeInTheDocument();
    expect(screen.getByText(cliente.nome)).toBeInTheDocument();
    expect(agendamentosApi.list).toHaveBeenCalledWith({ status: 'AGENDADO' });
  });

  it('lista clientes retornados pela API', async () => {
    selecionarEmpresa();
    renderApp('/app/clientes');

    expect(await screen.findByText(cliente.nome)).toBeInTheDocument();
    expect(screen.getByText(cliente.telefone)).toBeInTheDocument();
    expect(clientesApi.list).toHaveBeenCalledWith('');
  });

  it('cadastra cliente com os campos validados do formulário', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/clientes');
    await user.click(await screen.findByRole('button', { name: 'Novo cliente' }));
    await user.type(screen.getByLabelText('Nome completo *'), 'Cliente Novo');
    await user.type(screen.getByLabelText('Telefone com DDD *'), '31987654321');
    await user.click(screen.getByRole('button', { name: 'Salvar cliente' }));

    await waitFor(() => expect(clientesApi.create).toHaveBeenCalledWith({
      nome: 'Cliente Novo',
      telefone: '31987654321',
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Cliente cadastrado com sucesso.');
  });

  it('rejeita telefone inválido sem enviar o formulário à API', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/clientes');
    await user.click(await screen.findByRole('button', { name: 'Novo cliente' }));
    await user.type(screen.getByLabelText('Nome completo *'), 'Cliente Inválido');
    await user.type(screen.getByLabelText('Telefone com DDD *'), '123');
    await user.click(screen.getByRole('button', { name: 'Salvar cliente' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Informe o telefone com DDD, somente números (10 ou 11 dígitos).',
    );
    expect(clientesApi.create).not.toHaveBeenCalled();
  });

  it('edita o cliente selecionado e envia os dados alterados', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/clientes');
    const editButton = await screen.findByRole('button', { name: 'Editar' });
    await user.click(editButton);
    const nameInput = screen.getByLabelText('Nome completo *');
    await user.clear(nameInput);
    await user.type(nameInput, 'Cliente Atualizado');
    await user.click(screen.getByRole('button', { name: 'Salvar cliente' }));

    await waitFor(() => expect(clientesApi.update).toHaveBeenCalledWith(cliente.id, {
      nome: 'Cliente Atualizado',
      telefone: cliente.telefone,
    }));
  });

  it('mostra erro amigável quando a API responde conflito HTTP 409', async () => {
    const user = userEvent.setup();
    vi.mocked(clientesApi.create).mockRejectedValue(erroHttp(409, 'Telefone já cadastrado nesta empresa.'));
    selecionarEmpresa();
    renderApp('/app/clientes');
    await user.click(await screen.findByRole('button', { name: 'Novo cliente' }));
    await user.type(screen.getByLabelText('Nome completo *'), 'Cliente Repetido');
    await user.type(screen.getByLabelText('Telefone com DDD *'), '31987654321');
    await user.click(screen.getByRole('button', { name: 'Salvar cliente' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Telefone já cadastrado nesta empresa.');
    expect(apiErrorMessage(erroHttp(409, 'Conflito de agenda.'))).toBe('Conflito de agenda.');
  });
});

describe('profissionais e serviços', () => {
  it('cadastra um profissional', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/profissionais');
    await user.click(await screen.findByRole('button', { name: 'Novo profissional' }));
    await user.type(screen.getByLabelText('Nome *'), 'Profissional Novo');
    await user.click(screen.getByRole('button', { name: 'Salvar profissional' }));

    await waitFor(() => expect(profissionaisApi.create).toHaveBeenCalledWith('Profissional Novo'));
    expect(await screen.findByRole('status')).toHaveTextContent('Profissional cadastrado.');
  });

  it('edita o nome de um profissional', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/profissionais');
    const row = await screen.findByRole('row', { name: /Profissional Demonstração/ });
    await user.click(within(row).getByRole('button', { name: 'Editar' }));
    const nameInput = screen.getByLabelText('Nome *');
    await user.clear(nameInput);
    await user.type(nameInput, 'Profissional Atualizado');
    await user.click(screen.getByRole('button', { name: 'Salvar profissional' }));

    await waitFor(() => expect(profissionaisApi.update).toHaveBeenCalledWith(profissional.id, {
      nome: 'Profissional Atualizado',
    }));
    expect(await screen.findByRole('status')).toHaveTextContent('Profissional atualizado.');
  });

  it('lista profissionais e ativa um profissional inativo', async () => {
    const user = userEvent.setup();
    vi.mocked(profissionaisApi.list).mockResolvedValueOnce([profissionalInativo]);
    selecionarEmpresa();
    renderApp('/app/profissionais');
    const row = await screen.findByRole('row', { name: /Profissional Demonstração/ });

    await user.click(within(row).getByRole('button', { name: 'Ativar' }));

    await waitFor(() => expect(profissionaisApi.update).toHaveBeenCalledWith(profissional.id, { ativo: true }));
    expect(await screen.findByRole('status')).toHaveTextContent('Profissional ativado.');
  });

  it('lista serviços e edita preço e duração', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/servicos');
    const row = await screen.findByRole('row', { name: /Barba/ });

    await user.click(within(row).getByRole('button', { name: 'Editar' }));
    await user.clear(screen.getByLabelText('Preço (R$) *'));
    await user.type(screen.getByLabelText('Preço (R$) *'), '49,50');
    await user.clear(screen.getByLabelText('Duração (min) *'));
    await user.type(screen.getByLabelText('Duração (min) *'), '40');
    await user.click(screen.getByRole('button', { name: 'Salvar serviço' }));

    await waitFor(() => expect(servicosApi.update).toHaveBeenCalledWith(servicoBarba.id, {
      nome: servicoBarba.nome,
      descricao: servicoBarba.descricao,
      preco: 49.5,
      duracaoMin: 40,
    }));
  });

  it('cadastra um serviço após validar preço e duração', async () => {
    const user = userEvent.setup();
    vi.mocked(servicosApi.list).mockResolvedValue([]);
    selecionarEmpresa();
    renderApp('/app/servicos');
    await user.click(await screen.findByRole('button', { name: 'Novo serviço' }));
    await user.type(screen.getByLabelText('Nome do serviço *'), 'Serviço Novo');
    await user.type(screen.getByLabelText('Preço (R$) *'), '45,00');
    await user.type(screen.getByLabelText('Duração (min) *'), '35');
    await user.click(screen.getByRole('button', { name: 'Salvar serviço' }));

    await waitFor(() => expect(servicosApi.create).toHaveBeenCalledWith({
      nome: 'Serviço Novo',
      descricao: undefined,
      preco: 45,
      duracaoMin: 35,
    }));
  });

  it('desativa serviço pela ação de gerenciamento', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/servicos');
    const row = await screen.findByRole('row', { name: /Barba/ });

    await user.click(within(row).getByRole('button', { name: 'Desativar' }));

    await waitFor(() => expect(servicosApi.update).toHaveBeenCalledWith(servicoBarba.id, { ativo: false }));
    expect(await screen.findByRole('status')).toHaveTextContent('Serviço desativado.');
  });
});

describe('agendamentos e integração de cabeçalho', () => {
  it('calcula total e duração e envia agendamento com múltiplos serviços', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/agendamentos');
    await user.click(await screen.findByRole('button', { name: 'Novo agendamento' }));
    await user.selectOptions(await screen.findByLabelText('Cliente *'), String(cliente.id));
    await user.selectOptions(screen.getByLabelText('Profissional *'), String(profissional.id));
    await user.click(await screen.findByRole('checkbox', { name: /Barba/ }));
    await user.click(screen.getByRole('checkbox', { name: /Corte/ }));

    expect(await screen.findByText('R$ 60,00')).toBeInTheDocument();
    expect(screen.getByText('55 min', { exact: true })).toBeInTheDocument();
    await waitFor(() => expect(agendamentosApi.availability).toHaveBeenLastCalledWith(
      profissional.id,
      expect.any(String),
      [servicoBarba.id, servicoCorte.id],
    ));

    await user.selectOptions(screen.getByLabelText('Horário disponível *'), appointmentSlot);
    await user.click(screen.getByRole('button', { name: 'Confirmar agendamento' }));

    await waitFor(() => expect(agendamentosApi.create).toHaveBeenCalledWith(expect.objectContaining({
      clienteId: cliente.id,
      profissionalId: profissional.id,
      servicoIds: [servicoBarba.id, servicoCorte.id],
      inicio: appointmentSlot,
    })));
  });

  it('edita o agendamento e envia o horário e os serviços atualizados', async () => {
    const user = userEvent.setup();
    vi.mocked(agendamentosApi.list).mockResolvedValue([agendamento]);
    selecionarEmpresa();
    renderApp('/app/agendamentos');
    const row = await screen.findByRole('row', { name: /Cliente Demonstração/ });
    await user.click(within(row).getByRole('button', { name: 'Editar' }));

    await user.clear(screen.getByLabelText('Data *'));
    await user.type(screen.getByLabelText('Data *'), appointmentSlot.slice(0, 10));
    const availableSlot = await screen.findByRole('option', { name: '10:00' });
    await user.selectOptions(screen.getByLabelText('Horário disponível *'), availableSlot);
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    await waitFor(() => expect(agendamentosApi.update).toHaveBeenCalledWith(
      agendamento.id,
      expect.objectContaining({
        clienteId: cliente.id,
        profissionalId: profissional.id,
        inicio: appointmentSlot,
      }),
    ));
    expect(await screen.findByRole('status')).toHaveTextContent('Agendamento atualizado.');
  });

  it('mostra conflito HTTP 409 no formulário de agendamento', async () => {
    const user = userEvent.setup();
    vi.mocked(agendamentosApi.create).mockRejectedValue(erroHttp(409, 'Horário já ocupado.'));
    selecionarEmpresa();
    renderApp('/app/agendamentos');
    await user.click(await screen.findByRole('button', { name: 'Novo agendamento' }));
    await user.selectOptions(await screen.findByLabelText('Cliente *'), String(cliente.id));
    await user.selectOptions(screen.getByLabelText('Profissional *'), String(profissional.id));
    await user.click(await screen.findByRole('checkbox', { name: /Barba/ }));
    await user.selectOptions(await screen.findByLabelText('Horário disponível *'), appointmentSlot);
    await user.click(screen.getByRole('button', { name: 'Confirmar agendamento' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Horário já ocupado.');
  });

  it('permite tentar novamente quando os serviços não carregam', async () => {
    const user = userEvent.setup();
    vi.mocked(servicosApi.list)
      .mockRejectedValueOnce(erroHttp(500, 'Falha ao carregar serviços.'))
      .mockResolvedValueOnce([servicoBarba, servicoCorte]);
    selecionarEmpresa();
    renderApp('/app/agendamentos');
    await user.click(await screen.findByRole('button', { name: 'Novo agendamento' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Falha ao carregar serviços.');
    expect(screen.queryByText('Nenhum serviço cadastrado')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(await screen.findByRole('checkbox', { name: /Barba/ })).toBeInTheDocument();
    expect(servicosApi.list).toHaveBeenCalledTimes(2);
  });

  it('valida o intervalo de datas antes de consultar a agenda', async () => {
    const user = userEvent.setup();
    selecionarEmpresa();
    renderApp('/app/agendamentos');
    await screen.findByRole('heading', { name: 'Agendamentos' });
    await waitFor(() => expect(agendamentosApi.list).toHaveBeenCalledOnce());

    await user.type(screen.getByLabelText('De'), '2026-12-20');
    await user.type(screen.getByLabelText('Até'), '2026-12-10');
    await user.click(screen.getByRole('button', { name: 'Filtrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('A data inicial deve ser anterior ou igual à data final.');
    expect(agendamentosApi.list).toHaveBeenCalledOnce();
  });

  it('envia a transição de status solicitada e protege a ação com confirmação', async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    selecionarEmpresa();
    renderApp(`/app/agendamentos/${agendamento.id}`);
    await user.click(await screen.findByRole('button', { name: 'Concluir' }));

    await waitFor(() => expect(agendamentosApi.updateStatus).toHaveBeenCalledWith(agendamento.id, 'CONCLUIDO'));
    expect(confirm).toHaveBeenCalledOnce();
  });

  it('cancela o agendamento pelo endpoint de cancelamento', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    selecionarEmpresa();
    renderApp(`/app/agendamentos/${agendamento.id}`);
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));

    await waitFor(() => expect(agendamentosApi.cancel).toHaveBeenCalledWith(agendamento.id));
  });

  it('anexa o identificador da empresa selecionada às chamadas da API', async () => {
    selecionarEmpresa(empresaB);
    const adapter: AxiosAdapter = async (config) => ({
      data: [],
      status: 200,
      statusText: 'OK',
      headers: new AxiosHeaders(),
      config,
    });
    const adapterSpy = vi.fn(adapter);

    await api.get('/clientes', { adapter: adapterSpy });

    expect(adapterSpy.mock.calls[0]?.[0].headers.get('x-empresa-id')).toBe(String(empresaB.id));
  });
});
