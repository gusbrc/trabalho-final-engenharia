import api from './api';

// GET /api/notificacoes?unidadeId=&status= -> [notificacao]
export async function listarNotificacoes({ unidadeId, status } = {}) {
  const params = {};
  if (unidadeId) params.unidadeId = unidadeId;
  if (status) params.status = status;

  const { data } = await api.get('/api/notificacoes', { params });
  return data;
}

// GET /api/notificacoes/{id} -> notificacao
export async function buscarNotificacao(id) {
  const { data } = await api.get(`/api/notificacoes/${id}`);
  return data;
}

// POST /api/notificacoes (admin) -> 201 notificacao
export async function criarNotificacao({
  unidadeId, tipoInfracao, descricao, dataOcorrencia,
}) {
  const { data } = await api.post('/api/notificacoes', {
    unidadeId: Number(unidadeId),
    tipoInfracao,
    descricao,
    dataOcorrencia,
  });
  return data;
}

// POST /api/notificacoes/{id}/contestacao (proprietário) -> 201
export async function contestarNotificacao(id, texto) {
  const { data } = await api.post(
    `/api/notificacoes/${id}/contestacao`,
    { texto }
  );
  return data;
}

// PATCH /api/notificacoes/{id}/contestacao (admin) -> 200
export async function analisarContestacao(id, decisao, justificativa) {
  const { data } = await api.patch(
    `/api/notificacoes/${id}/contestacao`,
    { decisao, justificativa }
  );
  return data;
}

// "AAAA-MM-DD" -> "DD/MM/AAAA", sem passar por Date (evita mudar o dia pelo fuso).
export function formatarData(iso) {
  if (!iso) return '—';
  const [ano, mes, dia] = String(iso).slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

// Datas e horas da API estão em UTC. Sem fuso explícito, trata como UTC.
export function formatarDataHora(iso) {
  if (!iso) return '—';
  const texto = String(iso);
  const temFuso = /(Z|[+-]\d{2}:?\d{2})$/.test(texto);
  const data = new Date(temFuso ? texto : `${texto}Z`);

  if (Number.isNaN(data.getTime())) return texto;

  return data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

// Data de hoje no fuso do navegador, em "AAAA-MM-DD" (limite do campo de data).
export function hojeLocal() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

// Fim do prazo de contestação: dataRegistro + 5 dias (regra do backend).
export const PRAZO_CONTESTACAO_DIAS = 5;

export function prazoContestacao(dataRegistro) {
  if (!dataRegistro) return null;
  const texto = String(dataRegistro);
  const temFuso = /(Z|[+-]\d{2}:?\d{2})$/.test(texto);
  const registro = new Date(temFuso ? texto : `${texto}Z`);
  if (Number.isNaN(registro.getTime())) return null;
  return new Date(registro.getTime() + PRAZO_CONTESTACAO_DIAS * 24 * 60 * 60 * 1000).toISOString();
}

// Quanto falta até o prazo, em linguagem simples ("faltam 3 dias").
export function tempoRestante(prazoIso) {
  const ms = new Date(prazoIso).getTime() - Date.now();
  if (!(ms > 0)) return 'prazo encerrado';

  const horas = Math.floor(ms / (60 * 60 * 1000));
  if (horas < 1) return 'falta menos de 1 hora';
  if (horas < 24) return horas === 1 ? 'falta 1 hora' : `faltam ${horas} horas`;

  const dias = Math.floor(horas / 24);
  return dias === 1 ? 'falta 1 dia' : `faltam ${dias} dias`;
}
