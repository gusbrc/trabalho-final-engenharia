import { createContext, useContext, useEffect, useState } from 'react';
import { autenticar } from '../services/authService';
import {
  EVENTO_SESSAO_EXPIRADA,
  lerSessao,
  limparSessao,
  salvarSessao,
} from '../services/api';

const AuthContext = createContext(null);

export const PERFIS = {
  ADMINISTRADOR: 'ADMINISTRADOR',
  PROPRIETARIO: 'PROPRIETARIO',
};

// Área inicial de cada perfil. O perfil só escolhe a tela:
// quem autoriza de verdade é a API, pelo token.
export function areaDoPerfil(perfil) {
  if (perfil === PERFIS.ADMINISTRADOR) return '/admin';
  if (perfil === PERFIS.PROPRIETARIO) return '/proprietario';
  return '/login';
}

export function AuthProvider({ children }) {
  // Recupera a sessão salva, para o F5 não deslogar.
  const [sessao, setSessao] = useState(lerSessao);
  // true quando a sessão caiu por 401; o Login usa para explicar o motivo.
  const [sessaoExpirada, setSessaoExpirada] = useState(false);

  // api.js dispara este evento ao receber 401 com token.
  useEffect(() => {
    function aoExpirar() {
      setSessao(null);
      setSessaoExpirada(true);
    }

    window.addEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
    return () => window.removeEventListener(EVENTO_SESSAO_EXPIRADA, aoExpirar);
  }, []);

  async function login(email, senha) {
    const { token, id, nome, perfil } = await autenticar(email, senha);
    const dados = { token, id, nome, perfil };

    salvarSessao(dados);
    setSessao(dados);
    setSessaoExpirada(false);
    return dados;
  }

  function logout() {
    limparSessao();
    setSessao(null);
    setSessaoExpirada(false);
  }

  return (
    <AuthContext.Provider value={{
      sessao,
      autenticado: Boolean(sessao?.token),
      sessaoExpirada,
      login,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
