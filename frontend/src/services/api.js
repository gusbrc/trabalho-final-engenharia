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

    // As telas exibem error.message: a mensagem do backend ({status, mensagem})
    // quando existe; senão, uma mensagem padrão para o status.
    error.message = error.response?.data?.mensagem || mensagemPadrao(error);

    return Promise.reject(error);
  }
);

const MENSAGENS_POR_STATUS = {
  400: 'Os dados enviados são inválidos. Revise os campos e tente novamente.',
  401: 'Sua sessão expirou. Entre novamente.',
  403: 'Você não tem permissão para fazer isso.',
  404: 'Não encontramos o que você procurava.',
  409: 'Não foi possível concluir: o registro mudou de estado. Recarregue a página.',
  503: 'O serviço está indisponível no momento. Tente novamente em instantes.',
};

function mensagemPadrao(error) {
  if (error.code === 'ECONNABORTED') {
    return 'O servidor demorou para responder. Tente novamente.';
  }
  if (!error.response) {
    return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
  }
  return MENSAGENS_POR_STATUS[error.response.status]
    ?? 'Não foi possível concluir a solicitação. Tente novamente.';
}

// Erros em que vale oferecer "Tentar novamente": rede, timeout e serviço fora do ar.
export function erroTemporario(error) {
  const status = error?.response?.status;
  return !error?.response || status === 502 || status === 503 || status === 504;
}

export default api;
