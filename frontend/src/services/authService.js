import { apiRequest } from './api';

export async function autenticar(email, senha) {
  const endpoint =
    import.meta.env.VITE_LOGIN_PATH || '/api/auth/login';

  const resposta = await apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify({ email, senha }),
  });

  if (!resposta?.token || typeof resposta.token !== 'string') {
    throw new Error('Resposta de autenticacao invalida.');
  }

  return resposta;
}