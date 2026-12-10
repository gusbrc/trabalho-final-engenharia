# NormaHub

Implementação do MultaJá, trabalho final de Engenharia de Software I (UFPI), professor Pedro.
Equipe: Benjamim, João Vinicio e Gustavo.

O NormaHub é um sistema web para notificações de infração em condomínios. A administração registra a notificação de uma unidade; o proprietário a consulta e pode contestá-la em até 5 dias; a administração aceita ou rejeita a contestação, e o histórico fica guardado.

A arquitetura (microsserviços Spring Boot, API Gateway, Eureka, PostgreSQL por serviço e frontend React) está descrita em [docs/arquitetura.md](docs/arquitetura.md).

```
frontend/                   React 19 + Vite (interface)
backend/api-gateway/        Spring Cloud Gateway, porta 8080
backend/discovery-server/   Eureka, porta 8761
backend/usuarios-service/   login, JWT e unidades, porta 8081
backend/notificacoes-service/ notificações e contestações, porta 8082
docs/                       documento de arquitetura e diagrama
docker-compose.yml          sobe todo o ambiente
```

## Pré-requisitos

- **Docker** com **Docker Compose v2** (Docker Desktop no macOS e no Windows). É o suficiente para rodar tudo.
- **Node.js 22** e npm, só para rodar o frontend em modo de desenvolvimento (`npm run dev`).
- Portas livres no computador: **5173**, **8080**, **8761**, **5433** e **5434**.

Java e Gradle não precisam estar instalados: os serviços são compilados dentro das imagens Docker.

## Configuração

### 1. Variáveis do backend (`.env` na raiz)

Copie o modelo e preencha os valores:

```bash
cp .env.example .env
```

Conteúdo do `.env.example`:

```env
POSTGRES_USER=normahub
POSTGRES_PASSWORD=troque-esta-senha

# Minimo de 32 caracteres. Sugestao: openssl rand -hex 32
JWT_SECRET=troque-por-um-segredo-aleatorio-com-pelo-menos-32-caracteres

DEMO_PASSWORD=troque-esta-senha-de-demonstracao

CORS_ALLOWED_ORIGINS=http://localhost:5173
```

| Variável | Para que serve |
|---|---|
| `POSTGRES_USER` / `POSTGRES_PASSWORD` | Usuário e senha dos dois bancos PostgreSQL |
| `JWT_SECRET` | Segredo HS256 compartilhado por Gateway e serviços. **Mínimo de 32 caracteres**; gere com `openssl rand -hex 32` |
| `DEMO_PASSWORD` | Senha das três contas de demonstração, definida na primeira inicialização |
| `CORS_ALLOWED_ORIGINS` | Origens que podem chamar o Gateway (separadas por vírgula) |

O `.env` está no `.gitignore`. Não faça commit dele.

### 2. Variáveis do frontend (`frontend/.env`), só para `npm run dev`

```bash
cp frontend/.env.example frontend/.env
```

```env
VITE_API_URL=http://localhost:8080
VITE_USE_MOCKS=true
GATEWAY_URL=http://localhost:8080
```

- `VITE_USE_MOCKS=true`: a interface funciona sozinha, com dados falsos em memória, sem backend.
- `VITE_USE_MOCKS=false`: a interface chama o Gateway real em `VITE_API_URL`. **Use este valor para testar com o backend.**

A imagem Docker do frontend sempre usa `VITE_USE_MOCKS=false`.

## Execução com Docker Compose

Todos os comandos são executados na raiz do repositório.

```bash
# Backend completo: bancos, Eureka, usuarios-service, notificacoes-service e Gateway
docker compose up -d --build

# Backend + frontend em contêiner (Nginx na porta 5173)
docker compose --profile frontend up -d --build

# Acompanhar a subida (os serviços levam cerca de 1 minuto para ficar "healthy")
docker compose ps
docker compose logs -f api-gateway

# Parar mantendo os dados
docker compose down

# Parar e apagar os bancos (recomeça do zero, com os dados de demonstração)
docker compose down -v
```

### Frontend em modo de desenvolvimento

Com o backend no ar via Compose e `VITE_USE_MOCKS=false` em `frontend/.env`:

```bash
cd frontend
npm ci
npm run dev
```

Não rode o frontend do Compose e o `npm run dev` ao mesmo tempo: os dois usam a porta 5173.

## URLs

| Serviço | URL |
|---|---|
| Interface | http://localhost:5173 |
| API Gateway | http://localhost:8080 |
| Saúde do Gateway | http://localhost:8080/actuator/health |
| Painel do Eureka (serviços registrados) | http://localhost:8761 |
| PostgreSQL de usuários | `localhost:5433`, banco `usuarios_db` |
| PostgreSQL de notificações | `localhost:5434`, banco `notificacoes_db` |

`usuarios-service` (8081) e `notificacoes-service` (8082) não são publicados no computador: o acesso passa sempre pelo Gateway.

## Contas de demonstração

Criadas automaticamente na primeira inicialização do `usuarios-service`. A senha das três é o valor de **`DEMO_PASSWORD`** do `.env`.

| E-mail | Perfil | Unidades |
|---|---|---|
| `admin@normahub.com` | Administrador | todas |
| `joao@normahub.com` | Proprietário | Bloco A, 101 e 102 |
| `maria@normahub.com` | Proprietário | Bloco B, 201 e 202 |

Se você trocar `DEMO_PASSWORD` depois da primeira subida, as contas continuam com a senha antiga. Rode `docker compose down -v` e suba de novo para recriá-las.

No modo de mocks (`VITE_USE_MOCKS=true`), os mesmos e-mails entram com a senha `normahub`.

## Roteiro de teste

Execute com o backend recém-criado (`docker compose down -v` e depois `docker compose up -d --build`) e o frontend aberto em http://localhost:5173.

**1. Login e perfis**
1. Entre com `admin@normahub.com` e uma senha errada. Deve aparecer "E-mail ou senha inválidos.".
2. Entre com a senha correta. Você vai para `/admin`.
3. Digite `/proprietario` na barra de endereço. Você volta para `/admin`.

**2. Administrador registra uma notificação**
1. Clique em **Nova notificação**.
2. Tente avançar com campos vazios e com uma data futura. O formulário aponta os erros.
3. Escolha *Bloco A, unidade 101*, informe tipo, descrição e a data de hoje, revise e confirme.
4. A notificação aparece no painel como **Pendente**, com aviso de sucesso.
5. Use os filtros de unidade e de situação e confira que a lista e o endereço da página mudam.

**3. Proprietário contesta**
1. Saia e entre como `joao@normahub.com`.
2. O painel mostra a notificação com o prazo de contestação e o tempo restante.
3. Abra a notificação, escreva uma contestação e envie. A situação passa para **Contestada**.
4. A opção de contestar desaparece. Uma segunda tentativa pela API retorna 409.

**4. Acesso indevido**
1. Copie o endereço da notificação aberta pelo João (`/proprietario/notificacoes/<id>`).
2. Saia, entre como `maria@normahub.com` e cole o endereço. A tela mostra "Você não tem acesso a esta notificação" (403).
3. O painel da Maria não lista notificações do João.

**5. Administrador decide**
1. Saia e entre como `admin@normahub.com`. A contestação aparece em destaque no topo do painel.
2. Abra a notificação, escolha **Rejeitar** e tente confirmar sem justificativa. O formulário impede.
3. Escreva a justificativa e confirme. A notificação fica **Encerrada**.

**6. Proprietário vê a decisão**
1. Entre como `joao@normahub.com` e abra a notificação.
2. O histórico mostra o registro, a contestação, a decisão, a justificativa e as datas.

**7. Persistência e falha de serviço**
1. Rode `docker compose restart notificacoes-service`, espere ficar *healthy* e recarregue a página. Os dados continuam lá.
2. Rode `docker compose stop notificacoes-service` e recarregue. A interface mostra uma mensagem de erro com **Tentar novamente**, e o login continua funcionando.
3. Rode `docker compose start notificacoes-service`, espere cerca de 30 segundos e clique em **Tentar novamente**.

**8. Sessão expirada (opcional)**
O token vale 1 hora. Depois disso, qualquer ação leva de volta ao login com o aviso "Sua sessão expirou".

### Teste rápido pela linha de comando

```bash
# Login (troque a senha pelo DEMO_PASSWORD do .env)
curl -s -X POST http://localhost:8080/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@normahub.com","senha":"SUA_SENHA_DEMO"}'

# Com o token devolvido:
curl -s http://localhost:8080/api/unidades -H "Authorization: Bearer SEU_TOKEN"
```

## Problemas comuns

| Sintoma | Causa provável e solução |
|---|---|
| `required variable POSTGRES_USER is missing` | Falta o `.env` na raiz. Faça `cp .env.example .env` e preencha. |
| `port is already allocated` | Outra aplicação usa 5173, 8080, 8761, 5433 ou 5434. Pare-a ou libere a porta. |
| Login recusado com a senha `normahub` | Esse é o login dos mocks. Com o backend real, use o `DEMO_PASSWORD`. |
| A interface mostra dados que não existem no banco | `frontend/.env` ainda está com `VITE_USE_MOCKS=true`. Troque para `false` e reinicie o `npm run dev`. |
| Erro de CORS no console | A origem da interface não está em `CORS_ALLOWED_ORIGINS`. Ajuste o `.env` e rode `docker compose up -d`. |
| 503 logo após a subida | Os serviços ainda estão se registrando no Eureka. Espere alguns segundos e tente de novo. |
