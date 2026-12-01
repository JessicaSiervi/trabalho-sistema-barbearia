import { api } from './api';
import type { Empresa } from '../types/api';

export const empresasApi = {
  async list() {
    const { data } = await api.get<Empresa[]>('/empresas');
    return data.filter((empresa) => empresa.ativa);
  },
};
