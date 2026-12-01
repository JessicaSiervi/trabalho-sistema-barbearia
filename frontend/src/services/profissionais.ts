import { api } from './api';
import type { Agendamento, Profissional } from '../types/api';

export const profissionaisApi = {
  async list(ativos?: boolean) {
    const { data } = await api.get<Profissional[]>('/profissionais', {
      params: ativos ? { ativos: 'true' } : undefined,
    });
    return data;
  },
  async create(nome: string) {
    const { data } = await api.post<Profissional>('/profissionais', { nome });
    return data;
  },
  async update(id: number, input: { nome?: string; ativo?: boolean }) {
    const { data } = await api.patch<Profissional>(`/profissionais/${id}`, input);
    return data;
  },
  async history(id: number) {
    const { data } = await api.get<Agendamento[]>(`/profissionais/${id}/historico`);
    return data;
  },
  async remove(id: number) {
    await api.delete(`/profissionais/${id}`);
  },
};
