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
