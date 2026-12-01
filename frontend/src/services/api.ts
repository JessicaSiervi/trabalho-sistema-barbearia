import axios from 'axios';

const STORAGE_KEY = 'barbearia.empresa';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
  timeout: 12_000,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (raw) {
    try {
      const empresa = JSON.parse(raw) as { id?: number };
      if (Number.isInteger(empresa.id) && Number(empresa.id) > 0) {
        config.headers.set('x-empresa-id', String(empresa.id));
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }
  return config;
});

export function apiErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as { message?: string | string[] } | undefined;
    const message = Array.isArray(data?.message) ? data.message.join(' ') : data?.message;

    if (!error.response) return 'Não foi possível conectar à API. Verifique se o servidor está ativo.';
    if (status === 400) return message || 'Confira os dados informados e tente novamente.';
    if (status === 404) return message || 'O registro solicitado não foi encontrado.';
    if (status === 409) return message || 'A operação conflita com um dado já cadastrado.';
    return message || 'Não foi possível concluir a operação.';
  }
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.';
}
