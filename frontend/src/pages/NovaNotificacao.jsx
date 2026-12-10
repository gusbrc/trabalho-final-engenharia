import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import Loading from '../components/Loading';
import { listarUnidades, rotuloUnidade } from '../services/unidadeService';
import { criarNotificacao, formatarData, hojeLocal } from '../services/notificacaoService';
import '../styles/painel.css';

const VAZIO = { unidadeId: '', tipoInfracao: '', descricao: '', dataOcorrencia: '' };

export default function NovaNotificacao() {
  const navigate = useNavigate();
  const hoje = hojeLocal();

  const [unidades, setUnidades] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [form, setForm] = useState(VAZIO);
  const [confirmando, setConfirmando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    listarUnidades()
      .then(setUnidades)
      .catch(e => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  function alterar(campo) {
    return e => setForm(f => ({ ...f, [campo]: e.target.value }));
  }

  function validar() {
    if (!form.unidadeId) return 'Selecione a unidade.';
    if (!form.tipoInfracao.trim()) return 'Informe o tipo de infração.';
    if (!form.descricao.trim()) return 'Informe a descrição.';
    if (!form.dataOcorrencia) return 'Informe a data da ocorrência.';
    if (form.dataOcorrencia > hoje) return 'A data da ocorrência não pode ser futura.';
    return '';
  }

  // 1º passo: valida e mostra o resumo para confirmação.
  function revisar(event) {
    event.preventDefault();
    const problema = validar();
    setErro(problema);
    if (!problema) setConfirmando(true);
  }

  // 2º passo: envia. Após o 201, volta ao painel.
  async function enviar() {
    if (enviando) return;
    setEnviando(true);
    setErro('');

    try {
      await criarNotificacao({
        ...form,
        tipoInfracao: form.tipoInfracao.trim(),
        descricao: form.descricao.trim(),
      });
      navigate('/admin', {
        replace: true,
        state: { aviso: 'Notificação registrada com sucesso.' },
      });
    } catch (e) {
      setErro(e.message);
      setConfirmando(false);
      setEnviando(false);
    }
  }

  const unidadeEscolhida = unidades.find(u => String(u.id) === form.unidadeId);

  return (
    <>
      <Navbar />
      <main className="pagina pagina-estreita">
        <Link to="/admin" className="voltar">
          <ArrowLeft size={16} aria-hidden="true" /> Voltar ao painel
        </Link>

        <header className="pagina-cabecalho">
          <div>
            <h1>Nova notificação</h1>
            <p>Registre uma infração ao regimento para uma unidade.</p>
          </div>
        </header>

        <section className="cartao">
          {carregando ? (
            <Loading texto="Carregando unidades..." />
          ) : confirmando ? (
            <div className="confirmacao">
              <h2 className="secao-titulo">Confirme os dados</h2>
              <dl className="detalhes">
                <div><dt>Unidade</dt><dd>{rotuloUnidade(unidadeEscolhida)}</dd></div>
                <div><dt>Data da ocorrência</dt><dd>{formatarData(form.dataOcorrencia)}</dd></div>
                <div><dt>Tipo de infração</dt><dd>{form.tipoInfracao.trim()}</dd></div>
              </dl>
              <p className="texto-longo">{form.descricao.trim()}</p>

              <div className="form-acoes">
                <button
                  type="button"
                  className="botao botao-secundario"
                  onClick={() => setConfirmando(false)}
                  disabled={enviando}
                >
                  Corrigir
                </button>
                <button
                  type="button"
                  className="botao botao-primario"
                  onClick={enviar}
                  disabled={enviando}
                >
                  {enviando ? 'Registrando...' : 'Confirmar e registrar'}
                </button>
              </div>
            </div>
          ) : (
            <form className="formulario" onSubmit={revisar} noValidate>
              <div className="campo">
                <label htmlFor="unidadeId">Unidade</label>
                <select id="unidadeId" value={form.unidadeId} onChange={alterar('unidadeId')}>
                  <option value="">Selecione a unidade</option>
                  {unidades.map(u => (
                    <option key={u.id} value={u.id}>{rotuloUnidade(u)}</option>
                  ))}
                </select>
              </div>

              <div className="campo">
                <label htmlFor="tipoInfracao">Tipo de infração</label>
                <input
                  id="tipoInfracao"
                  type="text"
                  placeholder="Ex.: Barulho após as 22h"
                  value={form.tipoInfracao}
                  onChange={alterar('tipoInfracao')}
                  maxLength={150}
                />
              </div>

              <div className="campo">
                <label htmlFor="dataOcorrencia">Data da ocorrência</label>
                <input
                  id="dataOcorrencia"
                  type="date"
                  value={form.dataOcorrencia}
                  onChange={alterar('dataOcorrencia')}
                  max={hoje}
                />
              </div>

              <div className="campo">
                <label htmlFor="descricao">Descrição</label>
                <textarea
                  id="descricao"
                  rows={6}
                  placeholder="Descreva o ocorrido."
                  value={form.descricao}
                  onChange={alterar('descricao')}
                  maxLength={10000}
                />
              </div>

              {erro && <p className="alerta alerta-erro" role="alert">{erro}</p>}

              <div className="form-acoes">
                <Link to="/admin" className="botao botao-secundario">Cancelar</Link>
                <button type="submit" className="botao botao-primario">Revisar</button>
              </div>
            </form>
          )}

          {confirmando && erro && <p className="alerta alerta-erro" role="alert">{erro}</p>}
        </section>
      </main>
    </>
  );
}
