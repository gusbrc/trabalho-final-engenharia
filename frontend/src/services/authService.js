import api from './api';

// POST /api/auth/login -> {token, id, nome, perfil}
export async function autenticar(email, senha) {
  const { data } = await api.post('/api/auth/login', { email, senha });

  if (!data?.token || typeof data.token !== 'string') {
    throw new Error('Resposta de autenticação inválida.');
  }

  return data;
}
