import { api } from './api';
import type { Servico } from '../types/api';

export interface ServicoInput {
  nome: string;
  descricao?: string;
  preco: number;
  duracaoMin: number;
  ativo?: boolean;
}

export const servicosApi = {
  async list(ativos?: boolean) {
    const { data } = await api.get<Servico[]>('/servicos', {
      params: ativos ? { ativos: 'true' } : undefined,
    });
    return data;
  },
  async create(input: ServicoInput) {
    const { data } = await api.post<Servico>('/servicos', input);
    return data;
  },
  async update(id: number, input: Partial<ServicoInput>) {
    const { data } = await api.patch<Servico>(`/servicos/${id}`, input);
    return data;
  },
  async remove(id: number) {
    await api.delete(`/servicos/${id}`);
  },
};
