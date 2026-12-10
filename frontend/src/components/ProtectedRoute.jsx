import { Navigate } from 'react-router-dom';
import { areaDoPerfil, useAuth } from '../context/AuthContext';

// Controla só a navegação. A autorização real é feita pela API.
export default function ProtectedRoute({ perfil, children }) {
  const { sessao, autenticado } = useAuth();

  if (!autenticado) {
    return <Navigate to="/login" replace />;
  }

  if (perfil && sessao.perfil !== perfil) {
    return <Navigate to={areaDoPerfil(sessao.perfil)} replace />;
  }

  return children;
}
