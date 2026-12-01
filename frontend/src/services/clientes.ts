import { api } from './api';
import type { Cliente } from '../types/api';

export interface ClienteInput {
  nome: string;
  telefone: string;
  cpf?: string;
}

export const clientesApi = {
  async list(busca = '') {
    const { data } = await api.get<Cliente[]>('/clientes', { params: busca ? { busca } : undefined });
    return data;
  },
  async get(id: number) {
    const { data } = await api.get<Cliente>(`/clientes/${id}`);
    return data;
  },
  async create(input: ClienteInput) {
    const { data } = await api.post<Cliente>('/clientes', input);
    return data;
  },
  async update(id: number, input: Partial<ClienteInput>) {
    const { data } = await api.patch<Cliente>(`/clientes/${id}`, input);
    return data;
  },
  async remove(id: number) {
    await api.delete(`/clientes/${id}`);
  },
};
