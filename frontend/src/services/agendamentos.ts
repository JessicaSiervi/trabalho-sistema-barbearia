import { api } from './api';
import type {
  Agendamento,
  AgendamentoFilters,
  Disponibilidade,
  ResumoAgenda,
  StatusAgendamento,
} from '../types/api';

export interface AgendamentoInput {
  clienteId: number;
  profissionalId: number;
  inicio: string;
  servicoIds?: number[];
}

export interface CriarAgendamentoInput extends AgendamentoInput {
  servicoIds: number[];
}

export const agendamentosApi = {
  async list(filters: AgendamentoFilters = {}) {
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => value !== undefined && value !== ''),
    );
    const { data } = await api.get<Agendamento[]>('/agendamentos', { params });
    return data;
  },
  async get(id: number) {
    const { data } = await api.get<Agendamento>(`/agendamentos/${id}`);
    return data;
  },
  async summary() {
    const { data } = await api.get<ResumoAgenda>('/agendamentos/resumo');
    return data;
  },
  async availability(profissionalId: number, data: string, servicoIds: number[]) {
    const { data: result } = await api.get<Disponibilidade>('/agendamentos/disponibilidade', {
      params: { profissionalId, data, servicoIds: servicoIds.join(',') },
    });
    return result;
  },
  async create(input: CriarAgendamentoInput) {
    const { data } = await api.post<Agendamento>('/agendamentos', input);
    return data;
  },
  async update(id: number, input: Partial<AgendamentoInput>) {
    const { data } = await api.patch<Agendamento>(`/agendamentos/${id}`, input);
    return data;
  },
  async updateStatus(id: number, status: Exclude<StatusAgendamento, 'AGENDADO'>) {
    const { data } = await api.patch<Agendamento>(`/agendamentos/${id}/status`, { status });
    return data;
  },
  async cancel(id: number) {
    const { data } = await api.delete<Agendamento>(`/agendamentos/${id}`);
    return data;
  },
};
