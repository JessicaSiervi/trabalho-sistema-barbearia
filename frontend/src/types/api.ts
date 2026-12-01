export interface Empresa {
  id: number;
  nome: string;
  cnpj: string;
  telefone: string | null;
  endereco: string | null;
  ativa: boolean;
}

export interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  cpf: string | null;
  criadoEm: string;
}

export interface Profissional {
  id: number;
  nome: string;
  ativo: boolean;
}

export interface Servico {
  id: number;
  nome: string;
  descricao: string | null;
  preco: number;
  duracaoMin: number;
  ativo: boolean;
}

export type StatusAgendamento = 'AGENDADO' | 'CONCLUIDO' | 'CANCELADO' | 'FALTOU';

export interface AgendamentoServico {
  servicoId: number;
  precoCobrado: number;
  nomeCobrado: string;
  duracaoCobrada: number;
  servico: Pick<Servico, 'id' | 'nome' | 'preco' | 'duracaoMin' | 'ativo'>;
}

export interface Agendamento {
  id: number;
  inicio: string;
  fim: string;
  status: StatusAgendamento;
  clienteId: number;
  profissionalId: number;
  cliente: Pick<Cliente, 'id' | 'nome' | 'telefone'>;
  profissional: Pick<Profissional, 'id' | 'nome' | 'ativo'>;
  servicos: AgendamentoServico[];
}

export interface ResumoAgenda {
  pendentes: number;
  doDia: number;
  concluidos: number;
  cancelados: number;
  clientes: number;
  profissionais: number;
  proximos: Agendamento[];
}

export interface AgendamentoFilters {
  data?: string;
  dataInicio?: string;
  dataFim?: string;
  clienteId?: number;
  profissionalId?: number;
  status?: StatusAgendamento;
}

export interface Disponibilidade {
  duracaoMin: number;
  horarios: string[];
}
