import type { StatusAgendamento } from '../types/api';

const LABELS: Record<StatusAgendamento, string> = {
  AGENDADO: 'Pendente',
  CONCLUIDO: 'Concluído',
  CANCELADO: 'Cancelado',
  FALTOU: 'Não compareceu',
};

export function StatusBadge({ status }: { status: StatusAgendamento }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}>{LABELS[status]}</span>;
}
