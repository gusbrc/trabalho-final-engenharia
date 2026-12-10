# Implementação do MultaJá — NormaHub

## Documento de arquitetura

| | |
|---|---|
| **Instituição** | Universidade Federal do Piauí (UFPI) |
| **Disciplina** | Engenharia de Software I |
| **Professor** | Pedro |
| **Equipe** | Benjamim, João Vinicio e Gustavo |
| **Local e data** | Teresina, dezembro de 2026 |

---

## 1. Introdução

Em um condomínio, a aplicação de multas e advertências costuma depender de papel, de mensagens soltas em grupos e da memória de quem administra. O morador recebe uma notificação sem saber ao certo de que trata, até quando pode se defender ou a quem recorrer. A administração, por sua vez, não tem um histórico confiável do que foi notificado, contestado e decidido.

O **NormaHub** é a implementação do MultaJá proposta para este trabalho. Trata-se de um sistema web em que a administração registra notificações de infração vinculadas a uma unidade, e o proprietário dessa unidade consulta a notificação, apresenta uma contestação dentro do prazo e acompanha a decisão. Todo o percurso, do registro ao encerramento, fica guardado e visível para as duas partes.

Este documento descreve a arquitetura adotada: como o sistema foi dividido, o que cada parte faz, como as partes conversam entre si, como os dados são protegidos e guardados e como o conjunto é executado.

## 2. Escopo

### 2.1 O que o sistema faz

- Autenticação por e-mail e senha, com emissão de um token JWT válido por uma hora.
- Consulta das unidades do condomínio (bloco e número) e de seus proprietários.
- Registro de notificações de infração pela administração: unidade, tipo de infração, descrição e data da ocorrência.
- Listagem de notificações com filtro por unidade e por situação.
- Contestação de uma notificação pelo proprietário, com um único texto de defesa, em até **5 dias** a partir do registro.
- Análise da contestação pela administração, que a **aceita** ou **rejeita**. A rejeição exige justificativa.
- Histórico de cada notificação: registro, contestação, decisão e datas.

### 2.2 Ciclo de vida de uma notificação

| Situação da notificação | Significado | Próxima situação possível |
|---|---|---|
| `PENDENTE` | Registrada e ainda sem contestação | `CONTESTADA`, se o proprietário contestar dentro do prazo |
| `CONTESTADA` | Contestação enviada; aguarda análise (`AGUARDANDO_ANALISE`) | `ENCERRADA`, após a decisão |
| `ENCERRADA` | Contestação analisada: `ACEITA` ou `REJEITADA` | — |

Cada notificação admite no máximo uma contestação. Uma segunda tentativa, uma contestação fora do prazo ou uma contestação de notificação que não está pendente são recusadas com o status HTTP 409 (conflito).

### 2.3 O que ficou fora do escopo

Cadastro de usuários e de unidades pela interface (os dados de demonstração são carregados na inicialização), cobrança e pagamento de multas, envio de e-mails e anexos de arquivos. Esses pontos foram deixados de fora para concentrar o trabalho no fluxo principal de notificação e contestação.

## 3. Perfis de usuário

O sistema reconhece dois perfis. O perfil vai dentro do token JWT, e cada serviço o verifica antes de executar uma operação.

**Administrador (`ADMINISTRADOR`).** Representa o síndico ou a administração do condomínio. Vê todas as unidades e todas as notificações, registra novas notificações, acompanha as contestações pendentes e decide cada uma delas. Não pode contestar.

**Proprietário (`PROPRIETARIO`).** Representa o dono de uma ou mais unidades. Vê apenas as próprias unidades e as notificações ligadas a elas, contesta uma notificação pendente dentro do prazo e acompanha a decisão com a justificativa. Ao tentar abrir a notificação de outro proprietário, recebe 403 (acesso negado).

Na interface, cada perfil tem sua própria área (`/admin` e `/proprietario`). Um usuário que tenta abrir a área do outro perfil é redirecionado para a sua.

## 4. Visão geral da arquitetura

O NormaHub segue uma **arquitetura de microsserviços**. O frontend React conversa apenas com um **API Gateway**, que encaminha cada requisição ao serviço responsável. Os serviços se registram em um **servidor de descoberta (Eureka)** e cada um tem o **próprio banco PostgreSQL**. Tudo roda em contêineres Docker numa mesma rede, orquestrados pelo Docker Compose.

```mermaid
flowchart LR
    usuario(["Usuário<br/>Administrador ou Proprietário"])
    navegador["Navegador<br/>SPA React"]

    usuario --> navegador

    subgraph rede["Rede Docker normahub-net (bridge)"]
        direction LR

        frontend["frontend<br/>Nginx · porta 5173<br/>arquivos estáticos do React"]

        gateway["api-gateway<br/>porta 8080<br/>roteamento · CORS · validação do JWT"]

        eureka["discovery-server<br/>Eureka · porta 8761"]

        subgraph usuarios_bloco["Contexto de usuários"]
            usuarios["usuarios-service<br/>porta 8081<br/>login · emissão do JWT · unidades"]
            db_usuarios[("postgres-usuarios<br/>usuarios_db<br/>host 5433 → 5432")]
        end

        subgraph notificacoes_bloco["Contexto de notificações"]
            notificacoes["notificacoes-service<br/>porta 8082<br/>notificações · contestações · prazos"]
            db_notificacoes[("postgres-notificacoes<br/>notificacoes_db<br/>host 5434 → 5432")]
        end
    end

    navegador -- "HTTP · carrega a SPA" --> frontend
    navegador -- "HTTP/JSON + JWT Bearer<br/>localhost:8080/api/**" --> gateway

    gateway -- "HTTP/JSON + JWT<br/>/api/auth/** · /api/unidades/**" --> usuarios
    gateway -- "HTTP/JSON + JWT<br/>/api/notificacoes/**" --> notificacoes

    notificacoes -- "OpenFeign + JWT<br/>GET /api/unidades/{id}" --> usuarios

    usuarios -- "JPA/JDBC" --> db_usuarios
    notificacoes -- "JPA/JDBC" --> db_notificacoes

    usuarios -. "registro Eureka" .-> eureka
    notificacoes -. "registro e descoberta Eureka" .-> eureka
    gateway -. "descoberta Eureka (lb://)" .-> eureka
```

*Figura 1 — Componentes do NormaHub e suas comunicações. A fonte do diagrama está em [`docs/diagrama-arquitetura.mmd`](diagrama-arquitetura.mmd).*

Linhas contínuas indicam requisições; linhas tracejadas indicam registro e descoberta no Eureka. O navegador baixa a interface do contêiner `frontend`, mas as chamadas de API saem do próprio navegador para o Gateway na porta 8080 do computador. Por isso o Gateway é o único serviço de negócio com porta publicada. Os serviços de usuários e de notificações só são alcançáveis dentro da rede Docker.

## 5. Justificativa da divisão em dois serviços

A divisão seguiu os **contextos do domínio**, não as camadas técnicas. O sistema trata de dois assuntos com vocabulário, regras e ritmo de mudança diferentes:

1. **Quem é quem.** Usuários, senhas, perfis, unidades e a posse de cada unidade. São dados cadastrais que mudam pouco e que todo o sistema consulta.
2. **O que aconteceu.** Notificações, contestações, prazos e decisões. É onde estão as regras de negócio e onde ocorre a maior parte das escritas.

Separar esses contextos em `usuarios-service` e `notificacoes-service` traz quatro ganhos concretos para o projeto:

- **Responsabilidade única.** Credenciais e emissão de token ficam isoladas num só serviço. O serviço de notificações nunca vê uma senha e não sabe gerar tokens, apenas validá-los.
- **Dados independentes.** Cada serviço é dono do seu banco. A notificação guarda apenas os identificadores da unidade e do proprietário, copiados no momento do registro. Assim o histórico continua coerente mesmo que a posse de uma unidade mude depois.
- **Falhas contidas.** Se o serviço de notificações cair, o login e a consulta de unidades continuam funcionando, porque dependem só do serviço de usuários.
- **Trabalho em paralelo.** Cada integrante pôde evoluir uma parte com pouca interferência nas demais, combinando apenas o contrato da API.

A divisão não foi além disso de propósito. Separar, por exemplo, contestações em um terceiro serviço criaria uma transação distribuída para algo que hoje é uma única transação local: gravar a contestação e mudar a situação da notificação. Isso acrescentaria complexidade sem benefício para o tamanho do sistema.

## 6. Responsabilidades de cada parte

| Componente | Porta | Responsabilidades |
|---|---|---|
| **frontend** | 5173 | Interface React servida pelo Nginx. Tela de login, área do administrador (painel, nova notificação, análise de contestações) e área do proprietário (painel, detalhes, contestação). Guarda a sessão no `sessionStorage`, envia o token em cada chamada e trata os erros 400, 401, 403, 404, 409 e 503 com mensagens em português. |
| **api-gateway** | 8080 | Ponto único de entrada da API. Roteia `/api/auth/**` e `/api/unidades/**` para o serviço de usuários e `/api/notificacoes/**` para o de notificações, com balanceamento via Eureka (`lb://`). Aplica CORS para a origem do frontend, valida assinatura, expiração e claims do JWT, recusa rotas desconhecidas e responde 401 e 403 no formato `{status, mensagem}`. |
| **discovery-server** | 8761 | Servidor Eureka. Mantém o registro dos serviços ativos e seus endereços na rede, para que Gateway e Feign localizem os serviços pelo nome e não por IP fixo. |
| **usuarios-service** | 8081 | Autentica e-mail e senha (senhas com hash BCrypt), emite o JWT, lista as unidades conforme o perfil (todas para o administrador, apenas as próprias para o proprietário) e detalha uma unidade com controle de acesso. Carrega os dados de demonstração na primeira inicialização. |
| **notificacoes-service** | 8082 | Registra notificações (só administrador), lista com filtros por unidade e situação, detalha com controle de acesso, recebe contestações (só o proprietário da unidade, dentro de 5 dias, uma por notificação) e registra a decisão (só administrador, justificativa obrigatória na rejeição). Consulta a unidade no serviço de usuários via OpenFeign antes de registrar uma notificação. |
| **postgres-usuarios** | 5433 | Banco `usuarios_db`: tabelas de usuários e de unidades. |
| **postgres-notificacoes** | 5434 | Banco `notificacoes_db`: tabelas de notificações e de contestações. |

### 6.1 Contrato da API

| Método | Caminho | Perfil | Resposta de sucesso |
|---|---|---|---|
| `POST` | `/api/auth/login` | público | 200 `{token, id, nome, perfil}` |
| `GET` | `/api/unidades` | ambos | 200 lista de `{id, numero, bloco, proprietarioId}` |
| `GET` | `/api/unidades/{id}` | ambos | 200 unidade |
| `POST` | `/api/notificacoes` | administrador | 201 notificação |
| `GET` | `/api/notificacoes?unidadeId=&status=` | ambos | 200 lista de notificações |
| `GET` | `/api/notificacoes/{id}` | ambos | 200 notificação com a contestação, se houver |
| `POST` | `/api/notificacoes/{id}/contestacao` | proprietário | 201 notificação atualizada |
| `PATCH` | `/api/notificacoes/{id}/contestacao` | administrador | 200 notificação encerrada |

Os erros seguem um formato único, `{"status": 409, "mensagem": "..."}`, o que permite ao frontend exibir a mensagem sem conhecer a regra que a gerou. A resposta de uma notificação também traz dois indicadores calculados pelo servidor, `contestavel` e `contestacaoAberta`. Com eles, a interface decide o que mostrar sem duplicar a regra do prazo.

## 7. Tecnologias

| Camada | Tecnologia | Versão |
|---|---|---|
| Linguagem do backend | Java (Eclipse Temurin) | 17 |
| Framework | Spring Boot | 3.4.5 |
| Microsserviços | Spring Cloud | 2024.0.1 |
| Gateway | Spring Cloud Gateway (reativo, WebFlux) | via Spring Cloud 2024.0.1 |
| Descoberta | Netflix Eureka (servidor e cliente) | via Spring Cloud 2024.0.1 |
| Comunicação entre serviços | Spring Cloud OpenFeign + LoadBalancer | via Spring Cloud 2024.0.1 |
| Tolerância a falhas | Resilience4j (circuit breaker) | via Spring Cloud 2024.0.1 |
| Segurança | Spring Security + OAuth2 Resource Server (Nimbus JOSE) | via Spring Boot 3.4.5 |
| Persistência | Spring Data JPA (Hibernate) | via Spring Boot 3.4.5 |
| Validação | Jakarta Bean Validation | via Spring Boot 3.4.5 |
| Banco de dados | PostgreSQL | 16 (imagem `postgres:16-alpine`) |
| Build do backend | Gradle | 8.13 |
| Frontend | React | 19.3 |
| Build do frontend | Vite | 8.4 |
| Rotas do frontend | React Router | 7.18 |
| Cliente HTTP | Axios | 1.22 |
| Ícones | lucide-react | 1.89 |
| Lint | oxlint | 1.94 |
| Servidor web do frontend | Nginx | 1.27 (imagem `nginx:1.27-alpine`) |
| Build da imagem do frontend | Node.js | 22 (imagem `node:22-alpine`) |
| Contêineres | Docker e Docker Compose | — |

## 8. Segurança

### 8.1 Autenticação com JWT

O usuário envia e-mail e senha para `POST /api/auth/login`. O `usuarios-service` compara a senha com o hash BCrypt guardado no banco e, se ela confere, emite um **JWT assinado com HS256** (HMAC com SHA-256). O token contém:

| Claim | Conteúdo |
|---|---|
| `sub` | e-mail do usuário |
| `userId` | identificador numérico do usuário |
| `perfil` | `ADMINISTRADOR` ou `PROPRIETARIO` |
| `iat` | instante de emissão |
| `exp` | expiração: **1 hora** após a emissão (3600 segundos) |

O frontend guarda o token no `sessionStorage`, que é apagado ao fechar a aba, e o envia em todas as chamadas no cabeçalho `Authorization: Bearer <token>`. Se uma resposta vier com 401 depois do login (token expirado ou inválido), o frontend encerra a sessão e leva o usuário de volta ao login com o aviso "Sua sessão expirou".

### 8.2 Validação em camadas

O token é verificado em **dois pontos**. O Gateway recusa, antes de qualquer roteamento, um token mal assinado, expirado ou com claims inválidas (`userId` não positivo ou perfil desconhecido). Cada serviço valida o token de novo e aplica as regras de autorização: `@PreAuthorize` por perfil e verificação de posse (o proprietário só acessa o que é dele). A validação dupla é intencional: um serviço continua protegido mesmo que alguém o alcance sem passar pelo Gateway.

O segredo HMAC (`JWT_SECRET`) é compartilhado pelo Gateway e pelos dois serviços. Ele vem do arquivo `.env`, nunca do código, e precisa ter pelo menos 32 bytes; o Gateway se recusa a iniciar com um segredo menor.

### 8.3 Outras medidas

- **Senhas** guardadas apenas como hash BCrypt.
- **CORS** restrito às origens listadas em `CORS_ALLOWED_ORIGINS` (por padrão, `http://localhost:5173`), aos métodos `GET`, `POST`, `PATCH` e `OPTIONS` e aos cabeçalhos `Authorization` e `Content-Type`.
- **Rotas fechadas por padrão:** no Gateway, qualquer caminho fora do contrato é negado (`denyAll`).
- **Bancos não expostos à rede externa:** as portas 5433 e 5434 só aceitam conexões do próprio computador (`127.0.0.1`).
- **Validação de entrada** com Bean Validation (campos obrigatórios, tamanhos máximos, data da ocorrência não futura). A interface repete essas regras para dar retorno imediato, mas a palavra final é do servidor.
- **Segredos fora do repositório:** o `.env` real está no `.gitignore`; o repositório traz apenas o `.env.example`.

## 9. Persistência

Adotou-se o padrão **um banco por serviço** (*database per service*). Cada serviço tem uma instância PostgreSQL 16 própria, com volume Docker dedicado, e nenhum serviço acessa o banco do outro.

| Banco | Contêiner | Porta no host | Tabelas | Volume |
|---|---|---|---|---|
| `usuarios_db` | `postgres-usuarios` | 5433 | `usuarios`, `unidades` | `postgres-usuarios-data` |
| `notificacoes_db` | `postgres-notificacoes` | 5434 | `notificacoes`, `contestacoes` | `postgres-notificacoes-data` |

O acesso é feito com **Spring Data JPA** sobre o driver **JDBC** do PostgreSQL. O esquema é criado e atualizado pelo Hibernate na inicialização. Nas entidades de notificação e de contestação, um campo `@Version` faz **controle otimista de concorrência**: se duas pessoas alterarem a mesma notificação ao mesmo tempo, a segunda gravação falha em vez de sobrescrever a primeira em silêncio. A restrição de unicidade em `contestacoes.notificacao_id` garante, no próprio banco, uma única contestação por notificação.

Como os bancos são separados, não há chave estrangeira entre uma notificação e uma unidade. A integridade é garantida pela aplicação: antes de registrar, o `notificacoes-service` consulta a unidade no `usuarios-service` e grava o `proprietarioId` devolvido. Os dados sobrevivem ao reinício dos contêineres porque ficam nos volumes. Só o comando `docker compose down -v` os apaga.

## 10. Comunicação

O sistema usa três tipos de comunicação, todos síncronos:

**Navegador → Gateway → serviço (HTTP/JSON + JWT).** O frontend chama sempre `http://localhost:8080/api/...`. O Gateway escolhe a rota pelo prefixo do caminho, consulta o Eureka para obter o endereço atual do serviço (`lb://usuarios-service` ou `lb://notificacoes-service`) e repassa a requisição com o cabeçalho `Authorization` intacto.

**notificacoes-service → usuarios-service (OpenFeign).** Ao registrar uma notificação, o serviço de notificações precisa saber se a unidade existe e quem é o dono. Ele faz isso com um cliente declarativo OpenFeign (`UsuariosClient`) que chama `GET /api/unidades/{id}`, localiza o serviço de usuários pelo nome no Eureka e **repassa o JWT** do administrador que fez o pedido. O serviço de usuários, portanto, aplica à chamada interna as mesmas regras de acesso aplicadas ao usuário. A chamada tem limite de 3 s para conectar e 5 s para responder e é protegida por um **circuit breaker** do Resilience4j. Se o serviço de usuários estiver fora do ar, o registro falha rapidamente com 503 ("Serviço de usuários indisponível"), sem deixar a requisição pendurada.

**Serviços → Eureka (registro e descoberta).** Ao iniciar, cada serviço se registra no `discovery-server` e renova o registro a cada 5 segundos. O Gateway e o cliente Feign consultam esse registro para encontrar os serviços. Com isso, nenhum endereço de serviço fica fixo em configuração, e um contêiner recriado com outro IP volta a ser encontrado sozinho.

## 11. Execução

Todo o ambiente sobe com o Docker Compose a partir da raiz do repositório:

1. Copiar `.env.example` para `.env` e preencher `POSTGRES_PASSWORD`, `JWT_SECRET` (pelo menos 32 caracteres) e `DEMO_PASSWORD`.
2. Executar `docker compose up -d --build` para subir os bancos, o Eureka, os dois serviços e o Gateway. Para subir também o frontend em contêiner, executar `docker compose --profile frontend up -d --build`.
3. Abrir `http://localhost:5173`.

O Compose respeita a ordem de dependência por meio de *healthchecks*: os bancos precisam aceitar conexões e o Eureka precisa responder antes de os serviços iniciarem, e o frontend só sobe depois que o Gateway está saudável. Cada serviço Java é construído em uma imagem de dois estágios (JDK 17 para compilar, JRE 17 para executar). O frontend também tem dois estágios: Node 22 gera os arquivos estáticos e o Nginx 1.27 os serve, com redirecionamento das rotas da SPA para o `index.html`. Os contêineres Java usam o fuso `America/Fortaleza`.

O passo a passo completo, com as contas de demonstração e o roteiro de teste, está no [`README.md`](../README.md).

## 12. Conclusão

O NormaHub implementa o fluxo central do MultaJá: a administração registra uma notificação, o proprietário contesta dentro do prazo e a administração decide, com o histórico preservado de ponta a ponta. A arquitetura de microsserviços foi aplicada de forma proporcional ao problema. São dois serviços de negócio separados por contexto de domínio, cada um com seu banco, um Gateway como entrada única e o Eureka para descoberta. O resultado mostra, em escala pequena, os principais conceitos da disciplina: separação de responsabilidades, contratos de API, autenticação sem estado com JWT, isolamento de dados e tolerância a falhas.

A integração foi testada com o frontend chamando o Gateway real. Login, CORS, envio do token, perfis, cadastro, contestação, análise, recusa de acesso indevido (403), recusa de contestação repetida (409) e persistência após reinício funcionaram conforme o contrato.

Como evolução, a equipe identificou:

- **Timeout no Gateway:** configurar limites de conexão e de resposta para que a queda de um serviço resulte em 503 imediato, e não numa espera longa.
- **Migrações versionadas:** substituir a atualização automática do esquema pelo Hibernate por Flyway ou Liquibase.
- **Datas com fuso explícito:** enviar as datas com deslocamento (ISO 8601 com offset) em vez de horário local.
- **Renovação de sessão:** adotar *refresh token* para evitar novo login a cada hora.
- **Funcionalidades:** cadastro de usuários e unidades pela interface, notificação por e-mail e anexos de evidências.
