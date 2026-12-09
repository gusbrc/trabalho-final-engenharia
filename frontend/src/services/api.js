import axios from 'axios';
import { mockAdapter } from './mocks';

const SESSAO_KEY = 'normahub.sessao';

// Disparado quando a API responde 401 a uma requisição autenticada.
// O AuthContext escuta este evento para limpar o estado da sessão.
export const EVENTO_SESSAO_EXPIRADA = 'normahub:sessao-expirada';

export function lerSessao() {
  try {
    const sessao = JSON.parse(sessionStorage.getItem(SESSAO_KEY));
    return typeof sessao?.token === 'string' ? sessao : null;
  } catch {
    return null;
  }
}

export function salvarSessao(sessao) {
  sessionStorage.setItem(SESSAO_KEY, JSON.stringify(sessao));
}

export function limparSessao() {
  sessionStorage.removeItem(SESSAO_KEY);
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// Mocks: com VITE_USE_MOCKS=true as requisições não saem para a rede.
// Para entregar sem mocks, apague esta linha, o import acima e mocks.js.
if (import.meta.env.VITE_USE_MOCKS === 'true') api.defaults.adapter = mockAdapter;

api.interceptors.request.use(config => {
  const sessao = lerSessao();

  if (sessao) {
    config.headers.Authorization = `Bearer ${sessao.token}`;
  }

  return config;
});

api.interceptors.response.use(
  response => response,
  error => {
    const status = error.response?.status;

    // O 401 do login (credenciais erradas) não tem token e não é sessão expirada.
    if (status === 401 && error.config?.headers?.Authorization) {
      limparSessao();
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }

    // As telas exibem error.message: usa a mensagem do backend ({status, mensagem}).
    if (!error.response) {
      error.message = 'Não foi possível conectar ao servidor.';
    } else if (error.response.data?.mensagem) {
      error.message = error.response.data.mensagem;
    } else {
      error.message = 'Não foi possível concluir a solicitação.';
    }

    return Promise.reject(error);
  }
);

export default api;
