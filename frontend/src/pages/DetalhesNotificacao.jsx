import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { erroTemporario } from '../services/api';
import Navbar from '../components/Navbar';
import Loading from '../components/Loading';
import StatusBadge from '../components/StatusBadge';
import { areaDoPerfil, PERFIS, useAuth } from '../context/AuthContext';
import { listarUnidades, rotuloUnidade } from '../services/unidadeService';
import {
  analisarContestacao,
  buscarNotificacao,
  contestarNotificacao,
  formatarData,
  formatarDataHora,
  prazoContestacao,
  tempoRestante,
} from '../services/notificacaoService';
import '../styles/painel.css';

export default function DetalhesNotificacao() {
  const { id } = useParams();
  const { sessao } = useAuth();
  const isAdmin = sessao?.perfil === PERFIS.ADMINISTRADOR;
  const isProprietario = sessao?.perfil === PERFIS.PROPRIETARIO;
  const voltar = { para: areaDoPerfil(sessao?.perfil), rotulo: 'Notificações' };

  const [notificacao, setNotificacao] = useState(null);
  const [unidade, setUnidade] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [erroCarga, setErroCarga] = useState(null);
  const [aviso, setAviso] = useState('');
  const [tentativa, setTentativa] = useState(0);

  const carregar = useCallback(async () => {
    const [dados, unidades] = await Promise.all([
      buscarNotificacao(id),
      // Sem as unidades, a notificação ainda pode ser exibida.
      listarUnidades().catch(() => []),
    ]);
    setNotificacao(dados);
    setUnidade(unidades.find(u => u.id === dados.unidadeId) ?? null);
  }, [id]);

  useEffect(() => {
    setCarregando(true);
    setErroCarga(null);

    carregar()
      .catch(e => setErroCarga({
        mensagem: e.message,
        status: e.response?.status,
        temporario: erroTemporario(e),
      }))
      .finally(() => setCarregando(false));
  }, [carregar, tentativa]);

  // Depois do POST/PATCH (ou de um 409), recarrega para mostrar o estado atual.
  async function recarregar({ sucesso = '', falha = '' }) {
    setAviso(sucesso);
    setErro(falha);
    try {
      await carregar();
    } catch (e) {
      setErro(e.message);
    }
  }

  if (carregando || !notificacao) {
    return (
      <>
        <Navbar titulo="Notificação" voltar={voltar} />
        <main className="pagina">
          {carregando ? (
            <Loading texto="Carregando notificação..." />
          ) : (
            <div className="superficie vazio" role="alert">
              <strong>
                {erroCarga?.status === 404 ? 'Notificação não encontrada'
                  : erroCarga?.status === 403 ? 'Você não tem acesso a esta notificação'
                  : 'Não foi possível carregar a notificação'}
              </strong>
              <p>{erroCarga?.mensagem}</p>
              {erroCarga?.temporario ? (
                <button type="button" className="botao botao-secundario" onClick={() => setTentativa(t => t + 1)}>
                  Tentar novamente
                </button>
              ) : (
                <Link to={voltar.para} className="botao botao-secundario">Voltar às notificações</Link>
              )}
            </div>
          )}
        </main>
      </>
    );
  }

  const contestacao = notificacao.contestacao;
  const aguardandoDecisao = contestacao?.status === 'AGUARDANDO_ANALISE';
  const prazo = prazoContestacao(notificacao.dataRegistro);
  const prazoAberto = prazo && new Date(prazo) > new Date();

  return (
    <>
      <Navbar
        titulo={notificacao.tipoInfracao}
        descricao={`Notificação nº ${notificacao.id}. ${rotuloUnidade(unidade)}.`}
        voltar={voltar}
        acoes={<StatusBadge status={notificacao.status} />}
      />

      <main className="pagina">
        {aviso && <p className="alerta alerta-sucesso" role="status">{aviso}</p>}
        {erro && <p className="alerta alerta-erro" role="alert">{erro}</p>}

        <div className="detalhe">
          <div className="detalhe-principal">
            <section aria-labelledby="titulo-descricao">
              <h2 className="secao-titulo" id="titulo-descricao">O que aconteceu</h2>
              <p className="texto-longo">{notificacao.descricao}</p>
            </section>

            <section aria-labelledby="titulo-historico">
              <h2 className="secao-titulo" id="titulo-historico">Histórico</h2>
              <Historico notificacao={notificacao} souProprietario={isProprietario} />
            </section>
          </div>

          <aside className="detalhe-lateral">
            <dl className="superficie fatos">
              <div><dt>Unidade</dt><dd>{rotuloUnidade(unidade)}</dd></div>
              <div><dt>Data da ocorrência</dt><dd>{formatarData(notificacao.dataOcorrencia)}</dd></div>
              <div><dt>Registrada em</dt><dd>{formatarDataHora(notificacao.dataRegistro)}</dd></div>
              {!contestacao && notificacao.status === 'PENDENTE' && (
                <div>
                  <dt>Prazo para contestar</dt>
                  <dd>
                    {prazoAberto
                      ? `Até ${formatarDataHora(prazo)}`
                      : `Encerrado em ${formatarDataHora(prazo)}`}
                  </dd>
                </div>
              )}
              {contestacao?.dataAnalise && (
                <div>
                  <dt>Decisão da contestação</dt>
                  <dd>
                    <StatusBadge
                      status={contestacao.status}
                      rotulo={contestacao.status === 'ACEITA' ? 'Aceita' : 'Rejeitada'}
                    />
                    <span className="fato-data">em {formatarDataHora(contestacao.dataAnalise)}</span>
                  </dd>
                </div>
              )}
            </dl>

            {isProprietario && notificacao.contestavel && (
              <FormContestacao
                notificacaoId={notificacao.id}
                prazo={prazo}
                onRecarregar={recarregar}
              />
            )}

            {isAdmin && aguardandoDecisao && (
              <DecisaoContestacao
                notificacaoId={notificacao.id}
                onRecarregar={recarregar}
              />
            )}
          </aside>
        </div>
      </main>
    </>
  );
}

// Linha do tempo: registro -> contestação -> análise.
function Historico({ notificacao, souProprietario }) {
  const contestacao = notificacao.contestacao;
  const prazo = prazoContestacao(notificacao.dataRegistro);
  const prazoAberto = prazo && new Date(prazo) > new Date();

  return (
    <ol className="historico">
      <li className="evento">
        <div className="evento-titulo">
          <strong>Notificação registrada</strong>
          <span className="texto-suave">{formatarDataHora(notificacao.dataRegistro)}</span>
        </div>
        <p className="texto-suave">
          Infração ocorrida em {formatarData(notificacao.dataOcorrencia)}.
        </p>
      </li>

      {!contestacao && notificacao.status === 'PENDENTE' && (
        <li className="evento evento-espera">
          <div className="evento-titulo">
            <strong>{prazoAberto ? 'Prazo de contestação aberto' : 'Prazo de contestação encerrado'}</strong>
          </div>
          <p className="texto-suave">
            {prazoAberto
              ? `${souProprietario ? 'Você pode' : 'O proprietário pode'} contestar até ${formatarDataHora(prazo)} (${tempoRestante(prazo)}).`
              : `O prazo terminou em ${formatarDataHora(prazo)}, sem contestação.`}
          </p>
        </li>
      )}

      {contestacao && (
        <li className="evento">
          <div className="evento-titulo">
            <strong>{souProprietario ? 'Você enviou uma contestação' : 'Contestação enviada pelo proprietário'}</strong>
            <span className="texto-suave">{formatarDataHora(contestacao.dataEnvio)}</span>
          </div>
          <div className="evento-corpo">
            <p className="texto-longo">{contestacao.texto}</p>
          </div>
        </li>
      )}

      {contestacao?.status === 'AGUARDANDO_ANALISE' && (
        <li className="evento evento-espera">
          <div className="evento-titulo">
            <strong>Aguardando decisão da administração</strong>
          </div>
          {souProprietario && (
            <p className="texto-suave">
              Você verá aqui a decisão, a justificativa e a data da análise.
            </p>
          )}
        </li>
      )}

      {contestacao && contestacao.status !== 'AGUARDANDO_ANALISE' && (
        <li className="evento">
          <div className="evento-titulo">
            <strong>
              {contestacao.status === 'ACEITA' ? 'Contestação aceita' : 'Contestação rejeitada'}
            </strong>
            <span className="texto-suave">{formatarDataHora(contestacao.dataAnalise)}</span>
          </div>
          {contestacao.justificativa ? (
            <div className="evento-corpo">
              <small>Justificativa da administração</small>
              <p className="texto-longo">{contestacao.justificativa}</p>
            </div>
          ) : (
            <p className="texto-suave">Sem justificativa. A notificação foi encerrada.</p>
          )}
        </li>
      )}
    </ol>
  );
}

function DecisaoContestacao({ notificacaoId, onRecarregar }) {
  const [justificativa, setJustificativa] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function decidir(decisao) {
    if (enviando) return;

    const texto = justificativa.trim();

    if (decisao === 'REJEITADA' && !texto) {
      setErro('Para rejeitar, explique o motivo na justificativa.');
      return;
    }

    setErro('');
    setEnviando(true);

    try {
      await analisarContestacao(notificacaoId, decisao, texto || null);
      await onRecarregar({
        sucesso: decisao === 'ACEITA'
          ? 'Contestação aceita. A notificação foi encerrada.'
          : 'Contestação rejeitada. A notificação foi encerrada.',
      });
    } catch (e) {
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <section className="superficie decisao" aria-labelledby="titulo-decisao">
      <h2 className="secao-titulo" id="titulo-decisao">Decidir contestação</h2>
      <p className="texto-suave">
        Aceitando ou rejeitando, a notificação é encerrada e o proprietário vê a decisão.
      </p>

      <div className="campo">
        <label htmlFor="justificativa">Justificativa</label>
        <p className="campo-dica" id="justificativa-dica">Obrigatória para rejeitar.</p>
        <textarea
          id="justificativa"
          rows={5}
          aria-describedby="justificativa-dica"
          value={justificativa}
          onChange={e => setJustificativa(e.target.value)}
          maxLength={10000}
          disabled={enviando}
        />
      </div>

      {erro && <p className="alerta alerta-erro" role="alert">{erro}</p>}

      <div className="decisao-botoes">
        <button
          type="button"
          className="botao botao-perigo"
          onClick={() => decidir('REJEITADA')}
          disabled={enviando}
        >
          Rejeitar
        </button>
        <button
          type="button"
          className="botao botao-primario"
          onClick={() => decidir('ACEITA')}
          disabled={enviando}
        >
          Aceitar
        </button>
      </div>
      {enviando && <p className="texto-suave" role="status">Registrando decisão...</p>}
    </section>
  );
}

function FormContestacao({ notificacaoId, prazo, onRecarregar }) {
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function enviar(event) {
    event.preventDefault();
    if (enviando) return;

    const conteudo = texto.trim();
    if (!conteudo) {
      setErro('Escreva por que você discorda da notificação.');
      return;
    }

    setErro('');
    setEnviando(true);

    try {
      await contestarNotificacao(notificacaoId, conteudo);
      await onRecarregar({
        sucesso: 'Contestação enviada.',
      });
    } catch (e) {
      // 409: prazo vencido ou contestação já enviada. Mostra a mensagem
      // da API e recarrega, porque a notificação não é mais contestável.
      if (e.response?.status === 409) {
        await onRecarregar({ falha: e.message });
        setEnviando(false);
        return;
      }
      setErro(e.message);
      setEnviando(false);
    }
  }

  return (
    <form className="superficie decisao" onSubmit={enviar} noValidate aria-labelledby="titulo-contestar">
      <h2 className="secao-titulo" id="titulo-contestar">Contestar notificação</h2>
      <p className="texto-suave">
        Se discorda, explique o motivo. Você pode enviar uma única contestação,
        e {tempoRestante(prazo)} para o fim do prazo.
      </p>

      <div className="campo">
        <label htmlFor="texto-contestacao">Sua contestação</label>
        <textarea
          id="texto-contestacao"
          rows={7}
          value={texto}
          onChange={e => setTexto(e.target.value)}
          maxLength={10000}
          disabled={enviando}
        />
      </div>

      {erro && <p className="alerta alerta-erro" role="alert">{erro}</p>}

      <button type="submit" className="botao botao-primario botao-largo" disabled={enviando}>
        {enviando ? 'Enviando contestação...' : 'Enviar contestação'}
      </button>
    </form>
  );
}
