import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { erroTemporario } from '../services/api';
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
  const [revisando, setRevisando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [erroUnidades, setErroUnidades] = useState(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    setCarregando(true);
    setErroUnidades(null);

    listarUnidades()
      .then(setUnidades)
      .catch(e => setErroUnidades({ mensagem: e.message, temporario: erroTemporario(e) }))
      .finally(() => setCarregando(false));
  }, [tentativa]);

  function alterar(campo) {
    return e => setForm(f => ({ ...f, [campo]: e.target.value }));
  }

  function validar() {
    if (!form.unidadeId) return 'Selecione a unidade.';
    if (!form.dataOcorrencia) return 'Informe a data da ocorrência.';
    if (form.dataOcorrencia > hoje) return 'A data da ocorrência não pode ser futura.';
    if (!form.tipoInfracao.trim()) return 'Informe o tipo de infração.';
    if (!form.descricao.trim()) return 'Descreva o que aconteceu.';
    return '';
  }

  // 1º passo: valida e mostra o resumo.
  function revisar(event) {
    event.preventDefault();
    const problema = validar();
    setErro(problema);
    if (!problema) setRevisando(true);
  }

  // 2º passo: registra. Após o 201, volta ao painel.
  async function registrar() {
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
        state: { aviso: 'Notificação registrada. O proprietário já pode vê-la.' },
      });
    } catch (e) {
      setErro(e.message);
      setRevisando(false);
      setEnviando(false);
    }
  }

  const unidadeEscolhida = unidades.find(u => String(u.id) === form.unidadeId);

  return (
    <>
      <Navbar
        titulo={revisando ? 'Revise antes de registrar' : 'Nova notificação'}
        descricao={revisando
          ? 'Depois de registrada, a notificação aparece para o proprietário da unidade e não pode ser editada.'
          : 'Registre uma infração ao regimento. O proprietário terá 5 dias para contestar.'}
        voltar={{ para: '/admin', rotulo: 'Notificações' }}
      />

      <main className="pagina pagina-estreita">
        {erro && <p className="alerta alerta-erro" role="alert">{erro}</p>}

        {carregando ? (
          <Loading texto="Carregando unidades..." />
        ) : erroUnidades ? (
          <div className="superficie vazio" role="alert">
            <strong>Não foi possível carregar as unidades</strong>
            <p>{erroUnidades.mensagem}</p>
            {erroUnidades.temporario && (
              <button type="button" className="botao botao-secundario" onClick={() => setTentativa(t => t + 1)}>
                Tentar novamente
              </button>
            )}
          </div>
        ) : unidades.length === 0 ? (
          <div className="superficie vazio">
            <strong>Nenhuma unidade cadastrada</strong>
            <p>Para registrar uma notificação, o condomínio precisa ter unidades com proprietário.</p>
            <Link to="/admin" className="botao botao-secundario">Voltar às notificações</Link>
          </div>
        ) : revisando ? (
          <section className="superficie revisao" aria-label="Resumo da notificação">
            <dl>
              <div>
                <dt>Unidade</dt>
                <dd>{rotuloUnidade(unidadeEscolhida)}</dd>
              </div>
              <div>
                <dt>Data da ocorrência</dt>
                <dd>{formatarData(form.dataOcorrencia)}</dd>
              </div>
              <div className="revisao-descricao">
                <dt>Tipo de infração</dt>
                <dd>{form.tipoInfracao.trim()}</dd>
              </div>
              <div className="revisao-descricao">
                <dt>Descrição</dt>
                <dd className="texto-longo">{form.descricao.trim()}</dd>
              </div>
            </dl>

            <div className="form-acoes">
              <button
                type="button"
                className="botao botao-secundario"
                onClick={() => setRevisando(false)}
                disabled={enviando}
              >
                Corrigir dados
              </button>
              <button
                type="button"
                className="botao botao-primario"
                onClick={registrar}
                disabled={enviando}
              >
                {enviando ? 'Registrando...' : 'Registrar notificação'}
              </button>
            </div>
          </section>
        ) : (
          <form className="formulario" onSubmit={revisar} noValidate>
            <div className="campo-linha">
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
                <label htmlFor="dataOcorrencia">Data da ocorrência</label>
                <input
                  id="dataOcorrencia"
                  type="date"
                  value={form.dataOcorrencia}
                  onChange={alterar('dataOcorrencia')}
                  max={hoje}
                />
              </div>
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
              <label htmlFor="descricao">Descrição</label>
              <p className="campo-dica" id="descricao-dica">
                O proprietário lê este texto. Diga o que aconteceu, onde e quando.
              </p>
              <textarea
                id="descricao"
                rows={7}
                aria-describedby="descricao-dica"
                value={form.descricao}
                onChange={alterar('descricao')}
                maxLength={10000}
              />
            </div>

            <div className="form-acoes">
              <Link to="/admin" className="botao botao-secundario">Cancelar</Link>
              <button type="submit" className="botao botao-primario">Revisar</button>
            </div>
          </form>
        )}
      </main>
    </>
  );
}
