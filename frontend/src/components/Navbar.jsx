import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut } from 'lucide-react';
import { areaDoPerfil, PERFIS, useAuth } from '../context/AuthContext';
import logo from '../assets/normahub.svg';
import '../styles/navbar.css';

// Faixa verde do topo, a mesma identidade do painel lateral do login.
// Com `titulo`, vira o cabeçalho da página (voltar, título, descrição e ações).
export default function Navbar({ titulo, descricao, voltar, acoes, children }) {
  const { sessao, logout } = useAuth();
  const navigate = useNavigate();
  const papel = sessao?.perfil === PERFIS.ADMINISTRADOR ? 'Administrador' : 'Proprietário';

  function sair() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <header className="topo">
      <div className="topo-barra">
        <Link to={areaDoPerfil(sessao?.perfil)} className="topo-marca">
          <img src={logo} alt="" />
          <span>NormaHub</span>
        </Link>

        <div className="topo-usuario">
          <div className="topo-usuario-info">
            <strong>{sessao?.nome}</strong>
            {papel !== sessao?.nome && <span>{papel}</span>}
          </div>

          <button type="button" className="topo-sair" onClick={sair}>
            <LogOut size={16} aria-hidden="true" />
            <span>Sair</span>
          </button>
        </div>
      </div>

      {titulo && (
        <div className="topo-pagina">
          <div className="topo-pagina-texto">
            {voltar && (
              <Link to={voltar.para} className="topo-voltar">
                <ArrowLeft size={15} aria-hidden="true" />
                {voltar.rotulo}
              </Link>
            )}
            <div className="topo-acento" aria-hidden="true" />
            <h1>{titulo}</h1>
            {descricao && <p>{descricao}</p>}
            {children}
          </div>

          {acoes && <div className="topo-acoes">{acoes}</div>}
        </div>
      )}
    </header>
  );
}
