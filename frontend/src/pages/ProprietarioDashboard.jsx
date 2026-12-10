import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { erroTemporario } from '../services/api';
import Navbar from '../components/Navbar';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';
import { listarUnidades, rotuloUnidade } from '../services/unidadeService';
import {
  formatarData,
  formatarDataHora,
  listarNotificacoes,
  prazoContestacao,
  tempoRestante,
} from '../services/notificacaoService';
import '../styles/painel.css';

// "Bloco A, unidade 101 e Bloco A, unidade 102."
function listarUnidadesPorExtenso(unidades) {
  const nomes = unidades.map(rotuloUnidade);
  if (nomes.length === 0) return 'Suas notificações do condomínio.';
  if (nomes.length === 1) return `Sua unidade: ${nomes[0]}.`;
  return `Suas unidades: ${nomes.slice(0, -1).join('; ')} e ${nomes.at(-1)}.`;
}

export default function ProprietarioDashboard() {
  const { sessao } = useAuth();
  const primeiroNome = sessao?.nome?.split(' ')[0] ?? '';

  const [unidades, setUnidades] = useState([]);
  const [notificacoes, setNotificacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  // A API já devolve só as unidades e notificações deste proprietário.
  useEffect(() => {
    setCarregando(true);
    setErro(null);

    Promise.all([listarUnidades(), listarNotificacoes()])
      .then(([listaUnidades, listaNotificacoes]) => {
        setUnidades(listaUnidades);
        setNotificacoes(listaNotificacoes);
      })
      .catch(e => setErro({ mensagem: e.message, temporario: erroTemporario(e) }))
      .finally(() => setCarregando(false));
  }, [tentativa]);

  function unidadeDe(id) {
    return unidades.find(u => u.id === id);
  }

  const contestaveis = notificacoes.filter(n => n.contestavel);

  return (
    <>
      <Navbar
        titulo={`Olá, ${primeiroNome}`}
        descricao={carregando ? 'Suas notificações do condomínio.' : listarUnidadesPorExtenso(unidades)}
      />

      <main className="pagina">

        {contestaveis.length > 0 && (
          <section className="pendencias" aria-labelledby="titulo-contestaveis">
            <div className="pendencias-cabecalho">
              <h2 id="titulo-contestaveis">
                {contestaveis.length === 1
                  ? 'Você ainda pode contestar 1 notificação'
                  : `Você ainda pode contestar ${contestaveis.length} notificações`}
              </h2>
              <p className="texto-suave">
                Se discordar, envie sua contestação dentro do prazo de 5 dias.
              </p>
            </div>
            <ul>
              {contestaveis.map(n => {
                const prazo = prazoContestacao(n.dataRegistro);
                return (
                  <li key={n.id}>
                    <Link to={`/proprietario/notificacoes/${n.id}`} className="pendencia">
                      <div>
                        <strong>{n.tipoInfracao}</strong>
                        <span>
                          Prazo até {formatarDataHora(prazo)} ({tempoRestante(prazo)})
                        </span>
                      </div>
                      <span className="link">Ver e contestar</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <div className="lista-cabecalho">
          <h2 className="secao-titulo">Notificações recebidas</h2>
          {!carregando && !erro && (
            <span className="contagem">
              {notificacoes.length === 1 ? '1 notificação' : `${notificacoes.length} notificações`}
            </span>
          )}
        </div>

        <section className="superficie">
          {carregando ? (
            <Loading texto="Carregando suas notificações..." />
          ) : erro ? (
            <div className="vazio" role="alert">
              <strong>Não foi possível carregar suas notificações</strong>
              <p>{erro.mensagem}</p>
              {erro.temporario && (
                <button type="button" className="botao botao-secundario" onClick={() => setTentativa(t => t + 1)}>
                  Tentar novamente
                </button>
              )}
            </div>
          ) : notificacoes.length === 0 ? (
            <div className="vazio">
              <strong>Nenhuma notificação para suas unidades</strong>
              <p>Quando a administração registrar uma infração, ela aparece aqui.</p>
            </div>
          ) : (
            <ul className="lista-notificacoes">
              {notificacoes.map(n => (
                <li key={n.id}>
                  <Link to={`/proprietario/notificacoes/${n.id}`} className="item-notificacao">
                    <div className="item-topo">
                      <strong>{n.tipoInfracao}</strong>
                      <div className="selos">
                        <StatusBadge status={n.status} />
                        {n.contestacao && n.contestacao.status !== 'AGUARDANDO_ANALISE' && (
                          <StatusBadge
                            status={n.contestacao.status}
                            rotulo={n.contestacao.status === 'ACEITA'
                              ? 'Contestação aceita'
                              : 'Contestação rejeitada'}
                          />
                        )}
                      </div>
                    </div>
                    <p className="item-meta">
                      {rotuloUnidade(unidadeDe(n.unidadeId))}. Ocorrida em {formatarData(n.dataOcorrencia)}.
                      {n.status === 'PENDENTE' && !n.contestavel && !n.contestacao
                        && ' Prazo de contestação encerrado.'}
                      {n.contestacao?.status === 'AGUARDANDO_ANALISE'
                        && ' Sua contestação aguarda decisão.'}
                    </p>
                    <p className="item-descricao">{n.descricao}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
