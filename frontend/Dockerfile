# ---------- Estágio 1: build com Node 22 ----------
FROM node:22-alpine AS build
WORKDIR /app

# Dependências primeiro, para aproveitar o cache de camadas do Docker.
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Variáveis VITE_* são embutidas no JavaScript durante o build.
# O navegador chama o Gateway pela porta publicada no host, por isso o padrão
# é localhost:8080 (e não o nome do serviço na rede Docker).
ARG VITE_API_URL=http://localhost:8080
ENV VITE_API_URL=${VITE_API_URL}
# A imagem nunca usa os mocks, mesmo que alguém passe a variável.
ENV VITE_USE_MOCKS=false

RUN npm run build

# ---------- Estágio 2: Nginx servindo os arquivos estáticos ----------
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 5173

CMD ["nginx", "-g", "daemon off;"]
