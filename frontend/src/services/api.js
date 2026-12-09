const BASE_URL = import.meta.env.VITE_API_URL || '';

export async function apiRequest(path, options = {}) {
  const { token, headers, ...config } = options;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...config,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const error = new Error(
      data?.mensagem ||
      (response.status === 401
        ? 'Credenciais invalidas ou sessao expirada.'
        : 'Nao foi possivel concluir a solicitacao.')
    );

    error.status = response.status;
    throw error;
  }

  return data;
}