import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Login from './pages/Login';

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

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route path="/painel" element={
            <ProtectedRoute>
              <PainelProvisorio />
            </ProtectedRoute>
          } />

          <Route path="*" element={
            <Navigate to="/login" replace />
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}