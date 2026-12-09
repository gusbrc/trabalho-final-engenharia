import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import NovaNotificacao from './pages/NovaNotificacao';
import DetalhesNotificacao from './pages/DetalhesNotificacao';
import ProprietarioDashboard from './pages/ProprietarioDashboard';

// Provisório: o Login ainda redireciona para /painel.
// Sai na fase 2, com o redirecionamento por perfil.
function PainelProvisorio() {
  const { logout } = useAuth();

  return (
    <main style={{ padding: 40 }}>
      <h1>NormaHub</h1>
      <p>Autenticação realizada com sucesso.</p>
      <p>Painel em desenvolvimento.</p>
      <button onClick={logout}>Sair</button>
    </main>
  );
}

function protegida(elemento) {
  return <ProtectedRoute>{elemento}</ProtectedRoute>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/painel" element={protegida(<PainelProvisorio />)} />

      <Route path="/admin" element={protegida(<AdminDashboard />)} />
      <Route path="/admin/nova" element={protegida(<NovaNotificacao />)} />
      <Route path="/admin/notificacoes/:id" element={protegida(<DetalhesNotificacao />)} />

      <Route path="/proprietario" element={protegida(<ProprietarioDashboard />)} />
      <Route path="/proprietario/notificacoes/:id" element={protegida(<DetalhesNotificacao />)} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
