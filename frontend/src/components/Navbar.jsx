import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { areaDoPerfil, PERFIS, useAuth } from '../context/AuthContext';
import logo from '../assets/normahub.svg';
import '../styles/navbar.css';

export default function Navbar() {
  const { sessao, logout } = useAuth();
  const navigate = useNavigate();

  function sair() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={areaDoPerfil(sessao?.perfil)} className="navbar-brand">
          <img src={logo} alt="" />
          <span>NormaHub</span>
        </Link>

        <div className="navbar-user">
          <div className="navbar-user-info">
            <strong>{sessao?.nome}</strong>
            <span>
              {sessao?.perfil === PERFIS.ADMINISTRADOR
                ? 'Administrador'
                : 'Proprietário'}
            </span>
          </div>

          <button type="button" className="navbar-sair" onClick={sair}>
            <LogOut size={16} aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </div>
    </header>
  );
}
