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

// "Unidade 101 · Bloco A". Número e bloco sempre vêm de GET /api/unidades.
export function rotuloUnidade(unidade) {
  if (!unidade) return 'Unidade não identificada';
  return `Unidade ${unidade.numero} · Bloco ${unidade.bloco}`;
}
