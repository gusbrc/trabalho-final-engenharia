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

// Lê data e hora da API. Com fuso (Z ou +hh:mm), respeita o fuso. Sem fuso,
// é horário local: o backend roda com TZ=America/Fortaleza e envia
// LocalDateTime (ex.: "2026-12-09T22:11:00.511253"). Monta a data pelos
// componentes para não depender de o navegador aceitar microssegundos.
export function lerDataHora(iso) {
  if (!iso) return null;
  const texto = String(iso);

  if (/(Z|[+-]\d{2}:?\d{2})$/.test(texto)) {
    const data = new Date(texto);
    return Number.isNaN(data.getTime()) ? null : data;
  }

  const m = texto.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?/);
  if (!m) return null;
  const [, ano, mes, dia, hora, minuto, segundo = '0', fracao = '0'] = m;
  return new Date(
    Number(ano), Number(mes) - 1, Number(dia),
    Number(hora), Number(minuto), Number(segundo), Number(fracao.padEnd(3, '0'))
  );
}

export function formatarDataHora(iso) {
  if (!iso) return '—';
  const data = lerDataHora(iso);
  if (!data) return String(iso);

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
  const registro = lerDataHora(dataRegistro);
  if (!registro) return null;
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
