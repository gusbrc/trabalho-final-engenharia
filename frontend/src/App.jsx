import { Routes, Route, Navigate } from 'react-router-dom';
import { areaDoPerfil, PERFIS, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import NovaNotificacao from './pages/NovaNotificacao';
import DetalhesNotificacao from './pages/DetalhesNotificacao';
import ProprietarioDashboard from './pages/ProprietarioDashboard';

const { ADMINISTRADOR, PROPRIETARIO } = PERFIS;

function protegida(perfil, elemento) {
  return <ProtectedRoute perfil={perfil}>{elemento}</ProtectedRoute>;
}

// Rota desconhecida: logado vai para a própria área, senão para o login.
function RedirecionarInicio() {
  const { sessao } = useAuth();
  return <Navigate to={areaDoPerfil(sessao?.perfil)} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/admin" element={protegida(ADMINISTRADOR, <AdminDashboard />)} />
      <Route path="/admin/nova" element={protegida(ADMINISTRADOR, <NovaNotificacao />)} />
      <Route path="/admin/notificacoes/:id" element={protegida(ADMINISTRADOR, <DetalhesNotificacao />)} />

      <Route path="/proprietario" element={protegida(PROPRIETARIO, <ProprietarioDashboard />)} />
      <Route path="/proprietario/notificacoes/:id" element={protegida(PROPRIETARIO, <DetalhesNotificacao />)} />

      <Route path="*" element={<RedirecionarInicio />} />
    </Routes>
  );
}
