import api from './api';

// GET /api/unidades -> [{id, numero, bloco, proprietarioId}]
export async function listarUnidades() {
  const { data } = await api.get('/api/unidades');
  return data;
}

// GET /api/unidades/{id} -> {id, numero, bloco, proprietarioId}
export async function buscarUnidade(id) {
  const { data } = await api.get(`/api/unidades/${id}`);
  return data;
}
