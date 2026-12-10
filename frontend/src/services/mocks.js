// Mocks da API do NormaHub, usados só com VITE_USE_MOCKS=true.
// Funcionam como adaptador do axios: as requisições passam pelos mesmos
// interceptadores de api.js e recebem os mesmos status do backend.
// Regras e mensagens copiadas de usuarios-service e notificacoes-service.
//
// Contas (senha de todas: SENHA_MOCK):
//   admin@normahub.com  ADMINISTRADOR
//   joao@normahub.com   PROPRIETARIO  unidades 101-A e 102-A
//   maria@normahub.com  PROPRIETARIO  unidade 201-B

import { AxiosError } from 'axios';

export const SENHA_MOCK = 'normahub';

const ATRASO_MS = 400;
const PRAZO_CONTESTACAO_DIAS = 5;
const DIA_MS = 24 * 60 * 60 * 1000;

const usuarios = [
  { id: 1, nome: 'Administrador', email: 'admin@normahub.com', perfil: 'ADMINISTRADOR' },
  { id: 2, nome: 'João', email: 'joao@normahub.com', perfil: 'PROPRIETARIO' },
  { id: 3, nome: 'Maria', email: 'maria@normahub.com', perfil: 'PROPRIETARIO' },
];

const unidades = [
  { id: 1, numero: '101', bloco: 'A', proprietarioId: 2 },
  { id: 2, numero: '102', bloco: 'A', proprietarioId: 2 },
  { id: 3, numero: '201', bloco: 'B', proprietarioId: 3 },
];

function diasAtras(dias) {
  return new Date(Date.now() - dias * DIA_MS).toISOString();
}

function dataAtras(dias) {
  return diasAtras(dias).slice(0, 10);
}

// Estado em memória: some ao recarregar a página.
const notificacoes = [
  {
    // PENDENTE e contestável (registrada há 1 dia)
    id: 1,
    unidadeId: 1,
    proprietarioId: 2,
    tipoInfracao: 'Barulho após as 22h',
    descricao: 'Som alto vindo da unidade até 23h40, com reclamação de dois vizinhos.',
    dataOcorrencia: dataAtras(2),
    dataRegistro: diasAtras(1),
    status: 'PENDENTE',
    contestacao: null,
  },
  {
    // PENDENTE com prazo vencido (registrada há 8 dias)
    id: 2,
    unidadeId: 2,
    proprietarioId: 2,
    tipoInfracao: 'Vaga de garagem ocupada indevidamente',
    descricao: 'Veículo da unidade estacionado na vaga de visitantes por três dias seguidos.',
    dataOcorrencia: dataAtras(9),
    dataRegistro: diasAtras(8),
    status: 'PENDENTE',
    contestacao: null,
  },
  {
    // CONTESTADA, aguardando análise
    id: 3,
    unidadeId: 3,
    proprietarioId: 3,
    tipoInfracao: 'Lixo descartado fora do horário',
    descricao: 'Sacos de lixo deixados no hall do bloco B às 7h.',
    dataOcorrencia: dataAtras(3),
    dataRegistro: diasAtras(2),
    status: 'CONTESTADA',
    contestacao: {
      id: 1,
      texto: 'O lixo não era da minha unidade. Estava viajando nessa data.',
      dataEnvio: diasAtras(1),
      status: 'AGUARDANDO_ANALISE',
      justificativa: null,
      dataAnalise: null,
    },
  },
  {
    // ENCERRADA com contestação REJEITADA e justificativa
    id: 4,
    unidadeId: 1,
    proprietarioId: 2,
    tipoInfracao: 'Obra fora do horário permitido',
    descricao: 'Uso de furadeira no domingo às 8h.',
    dataOcorrencia: dataAtras(21),
    dataRegistro: diasAtras(20),
    status: 'ENCERRADA',
    contestacao: {
      id: 2,
      texto: 'Era uma instalação rápida, menos de 10 minutos.',
      dataEnvio: diasAtras(19),
      status: 'REJEITADA',
      justificativa: 'O regimento proíbe obras aos domingos, independentemente da duração.',
      dataAnalise: diasAtras(17),
    },
  },
];

let proximaNotificacaoId = 5;
let proximaContestacaoId = 3;

// ---------- utilitários ----------

class ErroMock extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

function falhar(status, mensagem) {
  throw new ErroMock(status, mensagem);
}

function vazio(valor) {
  return typeof valor !== 'string' || valor.trim() === '';
}

function hojeLocal() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

function prazoValido(notificacao) {
  const limite = new Date(notificacao.dataRegistro).getTime()
    + PRAZO_CONTESTACAO_DIAS * DIA_MS;
  return Date.now() <= limite;
}

function usuarioDoToken(config) {
  const cabecalho = config.headers?.get?.('Authorization')
    ?? config.headers?.Authorization;
  const token = typeof cabecalho === 'string'
    ? cabecalho.replace(/^Bearer\s+/i, '')
    : '';
  const usuario = usuarios.find(u => token === `mock-token-${u.id}`);

  if (!usuario) falhar(401, 'Token ausente, invalido ou expirado.');
  return usuario;
}

function exigirAdministrador(usuario) {
  if (usuario.perfil !== 'ADMINISTRADOR') {
    falhar(403, 'Operacao exclusiva de administradores.');
  }
}

function buscarNotificacao(id) {
  const notificacao = notificacoes.find(n => n.id === id);
  if (!notificacao) falhar(404, 'Notificacao nao encontrada.');
  return notificacao;
}

function verificarAcesso(notificacao, usuario) {
  if (usuario.perfil === 'ADMINISTRADOR') return;
  if (notificacao.proprietarioId === usuario.id) return;
  falhar(403, 'Voce nao possui acesso a esta notificacao.');
}

// Mesmo formato de GET /api/notificacoes/{id} no contrato.
function converter(notificacao, usuario) {
  const contestavel = usuario.perfil === 'PROPRIETARIO'
    && notificacao.proprietarioId === usuario.id
    && notificacao.status === 'PENDENTE'
    && notificacao.contestacao === null
    && prazoValido(notificacao);

  return structuredClone({ ...notificacao, contestavel });
}

// ---------- endpoints ----------

function login(body) {
  if (vazio(body.email) || vazio(body.senha)) {
    falhar(400, 'E-mail e senha sao obrigatorios.');
  }

  const usuario = usuarios.find(
    u => u.email.toLowerCase() === body.email.trim().toLowerCase()
  );

  if (!usuario || body.senha !== SENHA_MOCK) {
    falhar(401, 'E-mail ou senha invalidos.');
  }

  return [200, {
    token: `mock-token-${usuario.id}`,
    id: usuario.id,
    nome: usuario.nome,
    perfil: usuario.perfil,
  }];
}

function listarUnidades(usuario) {
  const lista = usuario.perfil === 'ADMINISTRADOR'
    ? unidades
    : unidades.filter(u => u.proprietarioId === usuario.id);

  return [200, structuredClone(lista)];
}

function buscarUnidade(usuario, id) {
  const unidade = unidades.find(u => u.id === id);

  if (!unidade) falhar(404, 'Unidade nao encontrada.');

  if (usuario.perfil !== 'ADMINISTRADOR' && unidade.proprietarioId !== usuario.id) {
    falhar(403, 'Voce nao possui acesso a esta unidade.');
  }

  return [200, structuredClone(unidade)];
}

function listarNotificacoes(usuario, params = {}) {
  const unidadeId = params.unidadeId ? Number(params.unidadeId) : null;
  const status = params.status || null;

  if (status && !['PENDENTE', 'CONTESTADA', 'ENCERRADA'].includes(status)) {
    falhar(400, 'Status invalido.');
  }

  const lista = notificacoes
    .filter(n => usuario.perfil === 'ADMINISTRADOR' || n.proprietarioId === usuario.id)
    .filter(n => !unidadeId || n.unidadeId === unidadeId)
    .filter(n => !status || n.status === status)
    .sort((a, b) => b.dataRegistro.localeCompare(a.dataRegistro))
    .map(n => converter(n, usuario));

  return [200, lista];
}

function criarNotificacao(usuario, body) {
  // Validação do DTO (@Valid) roda antes da regra de perfil no backend.
  if (!Number.isInteger(body.unidadeId) || body.unidadeId <= 0) {
    falhar(400, 'A unidade e obrigatoria.');
  }
  if (vazio(body.tipoInfracao)) falhar(400, 'O tipo de infracao e obrigatorio.');
  if (body.tipoInfracao.length > 150) falhar(400, 'O tipo de infracao deve ter no maximo 150 caracteres.');
  if (vazio(body.descricao)) falhar(400, 'A descricao e obrigatoria.');
  if (body.descricao.length > 10000) falhar(400, 'A descricao deve ter no maximo 10000 caracteres.');
  if (vazio(body.dataOcorrencia)) falhar(400, 'A data da ocorrencia e obrigatoria.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(body.dataOcorrencia)) falhar(400, 'Data da ocorrencia invalida.');
  if (body.dataOcorrencia > hojeLocal()) falhar(400, 'A data da ocorrencia nao pode ser futura.');

  exigirAdministrador(usuario);

  const unidade = unidades.find(u => u.id === body.unidadeId);
  if (!unidade) falhar(404, 'Unidade nao encontrada.');
  if (!unidade.proprietarioId) falhar(409, 'Unidade sem proprietario valido.');

  const notificacao = {
    id: proximaNotificacaoId++,
    unidadeId: unidade.id,
    proprietarioId: unidade.proprietarioId,
    tipoInfracao: body.tipoInfracao.trim(),
    descricao: body.descricao.trim(),
    dataOcorrencia: body.dataOcorrencia,
    dataRegistro: new Date().toISOString(),
    status: 'PENDENTE',
    contestacao: null,
  };

  notificacoes.push(notificacao);
  return [201, converter(notificacao, usuario)];
}

function detalharNotificacao(usuario, id) {
  const notificacao = buscarNotificacao(id);
  verificarAcesso(notificacao, usuario);
  return [200, converter(notificacao, usuario)];
}

function contestar(usuario, id, body) {
  if (vazio(body.texto)) falhar(400, 'O texto da contestacao e obrigatorio.');
  if (body.texto.length > 10000) falhar(400, 'O texto deve ter no maximo 10000 caracteres.');

  if (usuario.perfil !== 'PROPRIETARIO') {
    falhar(403, 'Somente proprietarios podem contestar.');
  }

  const notificacao = buscarNotificacao(id);
  verificarAcesso(notificacao, usuario);

  if (notificacao.contestacao) {
    falhar(409, 'Esta notificacao ja possui uma contestacao.');
  }
  if (notificacao.status !== 'PENDENTE') {
    falhar(409, 'Somente notificacoes pendentes podem ser contestadas.');
  }
  if (!prazoValido(notificacao)) {
    falhar(409, 'O prazo de contestacao expirou.');
  }

  notificacao.contestacao = {
    id: proximaContestacaoId++,
    texto: body.texto.trim(),
    dataEnvio: new Date().toISOString(),
    status: 'AGUARDANDO_ANALISE',
    justificativa: null,
    dataAnalise: null,
  };
  notificacao.status = 'CONTESTADA';

  return [201, converter(notificacao, usuario)];
}

function analisar(usuario, id, body) {
  if (!body.decisao) falhar(400, 'A decisao e obrigatoria.');

  exigirAdministrador(usuario);

  const notificacao = buscarNotificacao(id);
  const contestacao = notificacao.contestacao;

  if (!contestacao) falhar(404, 'Contestacao nao encontrada.');

  if (notificacao.status !== 'CONTESTADA'
      || contestacao.status !== 'AGUARDANDO_ANALISE') {
    falhar(409, 'Esta contestacao nao aguarda analise.');
  }
  if (body.decisao !== 'ACEITA' && body.decisao !== 'REJEITADA') {
    falhar(400, 'A decisao deve ser ACEITA ou REJEITADA.');
  }
  if (body.decisao === 'REJEITADA' && vazio(body.justificativa)) {
    falhar(400, 'A rejeicao exige uma justificativa.');
  }

  contestacao.status = body.decisao;
  contestacao.justificativa = vazio(body.justificativa)
    ? null
    : body.justificativa.trim();
  contestacao.dataAnalise = new Date().toISOString();
  // No backend, aceita ou rejeitada, a notificação é encerrada.
  notificacao.status = 'ENCERRADA';

  return [200, converter(notificacao, usuario)];
}

// ---------- roteamento ----------

function rotear(metodo, caminho, config, body) {
  if (metodo === 'post' && caminho === '/api/auth/login') {
    return login(body);
  }

  // Todas as outras rotas exigem token, como no Gateway.
  const usuario = usuarioDoToken(config);
  let m;

  if (metodo === 'get' && caminho === '/api/unidades') {
    return listarUnidades(usuario);
  }
  if (metodo === 'get' && (m = caminho.match(/^\/api\/unidades\/(\d+)$/))) {
    return buscarUnidade(usuario, Number(m[1]));
  }
  if (metodo === 'get' && caminho === '/api/notificacoes') {
    return listarNotificacoes(usuario, config.params);
  }
  if (metodo === 'post' && caminho === '/api/notificacoes') {
    return criarNotificacao(usuario, body);
  }
  if (metodo === 'get' && (m = caminho.match(/^\/api\/notificacoes\/(\d+)$/))) {
    return detalharNotificacao(usuario, Number(m[1]));
  }
  if ((m = caminho.match(/^\/api\/notificacoes\/(\d+)\/contestacao$/))) {
    if (metodo === 'post') return contestar(usuario, Number(m[1]), body);
    if (metodo === 'patch') return analisar(usuario, Number(m[1]), body);
  }

  falhar(404, 'Recurso nao encontrado.');
}

function lerCorpo(data) {
  if (!data) return {};
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data);
  } catch {
    falhar(400, 'JSON invalido.');
  }
}

export async function mockAdapter(config) {
  await new Promise(resolve => setTimeout(resolve, ATRASO_MS));

  const metodo = (config.method || 'get').toLowerCase();
  const caminho = new URL(config.url, 'http://mock').pathname;

  let status;
  let data;

  try {
    [status, data] = rotear(metodo, caminho, config, lerCorpo(config.data));
  } catch (erro) {
    if (!(erro instanceof ErroMock)) throw erro;
    status = erro.status;
    data = { status: erro.status, mensagem: erro.message };
  }

  const response = {
    data,
    status,
    statusText: String(status),
    headers: { 'content-type': 'application/json' },
    config,
    request: {},
  };

  if (status >= 200 && status < 300) return response;

  throw new AxiosError(
    `Request failed with status code ${status}`,
    status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    response.request,
    response
  );
}
