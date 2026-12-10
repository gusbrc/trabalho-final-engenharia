const ROTULOS = {
  PENDENTE: 'Pendente',
  CONTESTADA: 'Contestada',
  ENCERRADA: 'Encerrada',
  AGUARDANDO_ANALISE: 'Aguardando análise',
  ACEITA: 'Aceita',
  REJEITADA: 'Rejeitada',
};

// Serve para o status da notificação e para o da contestação.
export default function StatusBadge({ status }) {
  if (!status) return null;

  return (
    <span className={`badge badge-${status.toLowerCase()}`}>
      {ROTULOS[status] ?? status}
    </span>
  );
}
