import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Navbar from '../components/Navbar';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { listarUnidades, rotuloUnidade } from '../services/unidadeService';
import { formatarData, listarNotificacoes } from '../services/notificacaoService';
import '../styles/painel.css';

const STATUS = [
  { valor: 'PENDENTE', rotulo: 'Pendente' },
  { valor: 'CONTESTADA', rotulo: 'Contestada' },
  { valor: 'ENCERRADA', rotulo: 'Encerrada' },
];

export default function AdminDashboard() {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const unidadeId = searchParams.get('unidadeId') ?? '';
  const status = searchParams.get('status') ?? '';

  const [unidades, setUnidades] = useState([]);
  const [notificacoes, setNotificacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Unidades: para o filtro e para mostrar número/bloco na tabela.
  useEffect(() => {
    listarUnidades()
      .then(setUnidades)
      .catch(e => setErro(e.message));
  }, []);

  // Notificações: recarrega sempre que a query string muda.
  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErro('');

    listarNotificacoes({ unidadeId, status })
      .then(lista => { if (ativo) setNotificacoes(lista); })
      .catch(e => { if (ativo) setErro(e.message); })
      .finally(() => { if (ativo) setCarregando(false); });

    return () => { ativo = false; };
  }, [unidadeId, status]);

  function filtrar(campo, valor) {
    const params = new URLSearchParams(searchParams);
    if (valor) params.set(campo, valor);
    else params.delete(campo);
    setSearchParams(params, { replace: true });
  }

  function unidadeDe(id) {
    return unidades.find(u => u.id === id);
  }

  return (
    <>
      <Navbar />
      <main className="pagina">
        <header className="pagina-cabecalho">
          <div>
            <h1>Notificações</h1>
            <p>Notificações emitidas e contestações a analisar.</p>
          </div>
          <Link to="/admin/nova" className="botao botao-primario">
            <Plus size={16} aria-hidden="true" />
            Nova notificação
          </Link>
        </header>

        {location.state?.aviso && (
          <p className="alerta alerta-sucesso" role="status">{location.state.aviso}</p>
        )}

        <section className="cartao">
          <div className="filtros">
            <div className="campo">
              <label htmlFor="filtro-unidade">Unidade</label>
              <select
                id="filtro-unidade"
                value={unidadeId}
                onChange={e => filtrar('unidadeId', e.target.value)}
              >
                <option value="">Todas</option>
                {unidades.map(u => (
                  <option key={u.id} value={u.id}>{rotuloUnidade(u)}</option>
                ))}
              </select>
            </div>

            <div className="campo">
              <label htmlFor="filtro-status">Status</label>
              <select
                id="filtro-status"
                value={status}
                onChange={e => filtrar('status', e.target.value)}
              >
                <option value="">Todos</option>
                {STATUS.map(s => (
                  <option key={s.valor} value={s.valor}>{s.rotulo}</option>
                ))}
              </select>
            </div>
          </div>

          {erro && <p className="alerta alerta-erro" role="alert">{erro}</p>}

          {carregando ? (
            <Loading texto="Carregando notificações..." />
          ) : notificacoes.length === 0 ? (
            !erro && <p className="vazio">Nenhuma notificação encontrada.</p>
          ) : (
            <div className="tabela-container">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Unidade</th>
                    <th>Tipo de infração</th>
                    <th>Ocorrência</th>
                    <th>Status</th>
                    <th><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {notificacoes.map(n => (
                    <tr key={n.id}>
                      <td data-rotulo="Unidade">{rotuloUnidade(unidadeDe(n.unidadeId))}</td>
                      <td data-rotulo="Tipo">{n.tipoInfracao}</td>
                      <td data-rotulo="Ocorrência">{formatarData(n.dataOcorrencia)}</td>
                      <td data-rotulo="Status">
                        <div className="selos">
                          <StatusBadge status={n.status} />
                          {n.contestacao?.status === 'AGUARDANDO_ANALISE' && (
                            <span className="selo-analise">Contestação a analisar</span>
                          )}
                        </div>
                      </td>
                      <td className="tabela-acoes">
                        <Link to={`/admin/notificacoes/${n.id}`} className="link">
                          Ver detalhes
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
