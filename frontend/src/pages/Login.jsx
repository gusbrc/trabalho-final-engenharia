import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import logo from '../assets/normahub.svg';
import condominio from '../assets/condominio.svg';
import '../styles/login.css';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const { login } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();

    if (carregando) return;

    setErro('');
    setCarregando(true);

    try {
      await login(email.trim(), senha);
      navigate('/painel', { replace: true });
    } catch (error) {
      setErro(
        error instanceof TypeError
          ? 'Não foi possível conectar ao servidor.'
          : error.message
      );
    } finally {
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

            {erro && (
              <p className="error-message" role="alert">
                {erro}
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