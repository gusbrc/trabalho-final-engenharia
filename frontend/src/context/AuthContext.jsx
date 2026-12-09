import { createContext, useContext, useState } from 'react';
import { autenticar } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [sessao, setSessao] = useState(null);

  async function login(email, senha) {
    const dados = await autenticar(email, senha);
    setSessao(dados);
    return dados;
  }

  function logout() {
    setSessao(null);
  }

  return (
    <AuthContext.Provider value={{
      sessao,
      autenticado: Boolean(sessao?.token),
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