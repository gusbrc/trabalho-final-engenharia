import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { areaDoPerfil, useAuth } from '../context/AuthContext';
import logo from '../assets/normahub.svg';
import condominio from '../assets/condominio.svg';
import '../styles/login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const { sessao, autenticado, sessaoExpirada, login, logout } = useAuth();
  const navigate = useNavigate();

  // Quem já está logado vai direto para a própria área.
  if (autenticado) {
    return <Navigate to={areaDoPerfil(sessao.perfil)} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (carregando) return;

    setErro('');
    setCarregando(true);

    try {
      const dados = await login(email.trim(), senha);
      const area = areaDoPerfil(dados.perfil);

      if (area === '/login') {
        logout();
        setErro('Perfil de usuário não reconhecido.');
        setCarregando(false);
        return;
      }

      navigate(area, { replace: true });
    } catch (error) {
      if (error.response?.status === 401) {
        setErro('E-mail ou senha inválidos.');
      } else if (!error.response) {
        setErro('Não foi possível conectar ao servidor.');
      } else {
        setErro(error.message);
      }

      setCarregando(false);
    }
  }

  return (
    <div className="login-page">
      <aside className="login-side">

        <div className="side-brand">
          <img src={logo} alt="" />
          <span>NormaHub</span>
        </div>

        <div className="side-content">
          <img
            className="condominio-image"
            src={condominio}
            alt=""
          />

          <div className="side-description">
            <div className="accent-line" />

            <h2>Portal do condomínio</h2>

            <p>
              Consulte notificações e acompanhe
              suas contestações.
            </p>
          </div>
        </div>

        <footer className="side-footer">
          NormaHub © 2026
        </footer>

      </aside>

      <main className="login-main">

        <div className="mobile-brand">
          <img src={logo} alt="" />
          NormaHub
        </div>

        <section className="login-card">

          <header className="login-card-header">
            <h1>Entrar</h1>
            <p>Informe seu e-mail e senha.</p>
          </header>

          <form onSubmit={handleSubmit}>

            <div className="form-group">
              <label htmlFor="email">E-mail</label>

              <input
                id="email"
                name="email"
                type="email"
                placeholder="Digite seu e-mail"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="username"
                maxLength={254}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="senha">Senha</label>

              <div className="password-field">
                <input
                  id="senha"
                  name="senha"
                  type={mostrarSenha ? 'text' : 'password'}
                  placeholder="Digite sua senha"
                  value={senha}
                  onChange={e => setSenha(e.target.value)}
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setMostrarSenha(!mostrarSenha)}
                  aria-label={mostrarSenha
                    ? 'Ocultar senha'
                    : 'Mostrar senha'}
                >
                  {mostrarSenha
                    ? <EyeOff size={18} />
                    : <Eye size={18} />}
                </button>
              </div>
            </div>

            {erro ? (
              <p className="error-message" role="alert">
                {erro}
              </p>
            ) : sessaoExpirada && (
              <p className="info-message" role="status">
                Sua sessão expirou. Entre novamente para continuar.
              </p>
            )}

            <button
              type="submit"
              className="login-button"
              disabled={carregando}
            >
              {carregando ? 'Entrando...' : 'Entrar'}
            </button>

          </form>

          <div className="login-help">
            <strong>Problemas com o acesso?</strong>
            <p>Procure a administração do condomínio.</p>
          </div>

        </section>

        <footer className="main-footer">
          Sistema de gestão condominial
        </footer>

      </main>
    </div>
  );
}