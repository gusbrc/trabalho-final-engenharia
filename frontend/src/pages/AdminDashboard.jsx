import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { erroTemporario } from '../services/api';
import Navbar from '../components/Navbar';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { listarUnidades, rotuloUnidade } from '../services/unidadeService';
import {
  formatarData,
  formatarDataHora,
  listarNotificacoes,
} from '../services/notificacaoService';
import '../styles/painel.css';

const STATUS = [
  { valor: 'PENDENTE', rotulo: 'Pendente' },
  { valor: 'CONTESTADA', rotulo: 'Contestada' },
  { valor: 'ENCERRADA', rotulo: 'Encerrada' },
];

export default function AdminDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const unidadeId = searchParams.get('unidadeId') ?? '';
  const status = searchParams.get('status') ?? '';
  const filtrando = Boolean(unidadeId || status);

  const [unidades, setUnidades] = useState([]);
  const [pendencias, setPendencias] = useState([]);
  const [notificacoes, setNotificacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState(null);
  const [erroApoio, setErroApoio] = useState('');
  const [tentativa, setTentativa] = useState(0);
  // Aviso de sucesso vindo da tela de cadastro. Fica só nesta visita:
  // o state é limpo do histórico para não reaparecer num F5.
  const [aviso] = useState(location.state?.aviso ?? '');

  useEffect(() => {
    if (location.state?.aviso) {
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
  }, []); // só na chegada à página

  // Unidades (filtro e número/bloco) e contestações à espera de decisão.
  // As pendências não dependem dos filtros da lista.
  useEffect(() => {
    setErroApoio('');

    listarUnidades()
      .then(setUnidades)
      .catch(e => setErroApoio(e.message));

    listarNotificacoes({ status: 'CONTESTADA' })
      .then(lista => setPendencias(
        lista.filter(n => n.contestacao?.status === 'AGUARDANDO_ANALISE')
      ))
      .catch(e => setErroApoio(e.message));
  }, [tentativa]);

  // Lista: recarrega sempre que a query string muda.
  useEffect(() => {
    let ativo = true;
    setCarregando(true);
    setErroLista(null);

    listarNotificacoes({ unidadeId, status })
      .then(lista => { if (ativo) setNotificacoes(lista); })
      .catch(e => {
        if (!ativo) return;
        setNotificacoes([]);
        setErroLista({ mensagem: e.message, temporario: erroTemporario(e) });
      })
      .finally(() => { if (ativo) setCarregando(false); });

    return () => { ativo = false; };
  }, [unidadeId, status, tentativa]);

  function filtrar(campo, valor) {
    const params = new URLSearchParams(searchParams);
    if (valor) params.set(campo, valor);
    else params.delete(campo);
    setSearchParams(params, { replace: true });
  }

  function limparFiltros() {
    setSearchParams({}, { replace: true });
  }

  function unidadeDe(id) {
    return unidades.find(u => u.id === id);
  }

  return (
    <>
      <Navbar
        titulo="Notificações"
        descricao="Acompanhe as infrações registradas e decida as contestações enviadas pelos proprietários."
        acoes={
          <Link to="/admin/nova" className="botao botao-primario">
            <Plus size={17} aria-hidden="true" />
            Nova notificação
          </Link>
        }
      />

      <main className="pagina">
        {aviso && <p className="alerta alerta-sucesso" role="status">{aviso}</p>}
        {erroApoio && !erroLista && (
          <p className="alerta alerta-erro" role="alert">{erroApoio}</p>
        )}

        {pendencias.length > 0 && (
          <section className="pendencias" aria-labelledby="titulo-pendencias">
            <div className="pendencias-cabecalho">
              <h2 id="titulo-pendencias">
                {pendencias.length === 1
                  ? '1 contestação aguarda sua decisão'
                  : `${pendencias.length} contestações aguardam sua decisão`}
              </h2>
              <p className="texto-suave">
                O proprietário fica esperando até você aceitar ou rejeitar.
              </p>
            </div>
            <ul>
              {pendencias.map(n => (
                <li key={n.id}>
                  <Link to={`/admin/notificacoes/${n.id}`} className="pendencia">
                    <div>
                      <strong>{n.tipoInfracao}</strong>
                      <span>
                        {rotuloUnidade(unidadeDe(n.unidadeId))}, contestada em{' '}
                        {formatarDataHora(n.contestacao.dataEnvio)}
                      </span>
                    </div>
                    <span className="link">Analisar</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="lista-cabecalho">
          <div className="filtros">
            <div className="campo">
              <label htmlFor="filtro-unidade">Unidade</label>
              <select
                id="filtro-unidade"
                value={unidadeId}
                onChange={e => filtrar('unidadeId', e.target.value)}
              >
                <option value="">Todas as unidades</option>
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
                <option value="">Todos os status</option>
                {STATUS.map(s => (
                  <option key={s.valor} value={s.valor}>{s.rotulo}</option>
                ))}
              </select>
            </div>
          </div>

          {!carregando && !erroLista && (
            <span className="contagem" aria-live="polite">
              {notificacoes.length === 1
                ? '1 notificação'
                : `${notificacoes.length} notificações`}
            </span>
          )}
        </div>

        <section className="superficie">
          {carregando ? (
            <Loading texto="Carregando notificações..." />
          ) : erroLista ? (
            <div className="vazio" role="alert">
              <strong>Não foi possível carregar as notificações</strong>
              <p>{erroLista.mensagem}</p>
              {erroLista.temporario && (
                <button type="button" className="botao botao-secundario" onClick={() => setTentativa(t => t + 1)}>
                  Tentar novamente
                </button>
              )}
            </div>
          ) : notificacoes.length === 0 ? (
            filtrando ? (
              <div className="vazio">
                <strong>Nenhuma notificação com esses filtros</strong>
                <p>Mude a unidade ou o status, ou veja todas as notificações.</p>
                <button type="button" className="botao botao-secundario" onClick={limparFiltros}>
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="vazio">
                <strong>Nenhuma notificação registrada</strong>
                <p>Quando uma infração acontecer, registre-a para notificar o proprietário.</p>
                <Link to="/admin/nova" className="botao botao-primario">
                  Registrar notificação
                </Link>
              </div>
            )
          ) : (
            <div className="tabela-container">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Infração</th>
                    <th>Unidade</th>
                    <th>Ocorrência</th>
                    <th>Status</th>
                    <th><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {notificacoes.map(n => (
                    <tr key={n.id}>
                      <td className="tabela-tipo">{n.tipoInfracao}</td>
                      <td data-rotulo="Unidade">{rotuloUnidade(unidadeDe(n.unidadeId))}</td>
                      <td data-rotulo="Ocorrência">{formatarData(n.dataOcorrencia)}</td>
                      <td>
                        <div className="selos">
                          <StatusBadge status={n.status} />
                          {n.contestacao?.status === 'AGUARDANDO_ANALISE' && (
                            <span className="selo-analise">Aguarda decisão</span>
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
