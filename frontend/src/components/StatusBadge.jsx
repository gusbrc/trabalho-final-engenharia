const ROTULOS = {
  PENDENTE: 'Pendente',
  CONTESTADA: 'Contestada',
  ENCERRADA: 'Encerrada',
  AGUARDANDO_ANALISE: 'Aguardando análise',
  ACEITA: 'Aceita',
  REJEITADA: 'Rejeitada',
};

// Serve para o status da notificação e para o da contestação.
// `rotulo` troca o texto quando o contexto pede mais clareza.
export default function StatusBadge({ status, rotulo }) {
  if (!status) return null;

  return (
    <span className={`badge badge-${status.toLowerCase()}`}>
      {rotulo ?? ROTULOS[status] ?? status}
    </span>
  );
}
