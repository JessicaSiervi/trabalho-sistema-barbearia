import { AlertCircle, CheckCircle2 } from 'lucide-react';

export function Feedback({ error, success }: { error?: string; success?: string }) {
  if (!error && !success) return null;
  const message = error || success;
  return (
    <div className={`feedback ${error ? 'feedback-error' : 'feedback-success'}`} role={error ? 'alert' : 'status'}>
      {error ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
      <span>{message}</span>
    </div>
  );
}

export function LoadingState({ label = 'Carregando...' }: { label?: string }) {
  return <div className="state-box" role="status"><span className="spinner" />{label}</div>;
}

export function EmptyState({ title, detail }: { title: string; detail?: string }) {
  return <div className="state-box empty-state"><strong>{title}</strong>{detail && <span>{detail}</span>}</div>;
}
