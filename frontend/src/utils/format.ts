import type { StatusAgendamento } from '../types/api';

export function moeda(valor: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
}

export function dataHora(valor: string) {
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(valor));
}

export function dataCurta(valor: string) {
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(new Date(valor));
}

export function hora(valor: string) {
  return new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(valor));
}

export function statusLabel(status: StatusAgendamento) {
  return {
    AGENDADO: 'Pendente',
    CONCLUIDO: 'Concluído',
    CANCELADO: 'Cancelado',
    FALTOU: 'Não compareceu',
  }[status];
}
