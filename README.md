# Nexa Monorepo

Base do monorepo do produto Nexa com backend Django/DRF e mobile Expo.

## Estrutura

- `apps/api`: backend Django + DRF
- `apps/mobile`: app Expo (React Native + TS)
- `infra`: espaco reservado para infra futura
- `docs`: documentacao minima
- `scripts`: atalhos para Docker Compose

## Requisitos

- Docker Desktop
- Node.js 18+ (para o app mobile)

## Configuracao

1) Crie os arquivos de ambiente:

```bash
copy .env.example .env
copy apps\mobile\.env.example apps\mobile\.env
```

2) Suba a infraestrutura local:

```bash
docker compose up --build
```

3) Rode as migracoes:

```bash
docker compose exec api python manage.py migrate
```

4) Acesse o Swagger:

- `http://localhost:8000/api/schema/swagger-ui/`

## Mobile (Expo)

```bash
cd apps/mobile
npm install
npm run start
```

Se for usar dispositivo fisico, ajuste `EXPO_PUBLIC_API_URL` para o IP da sua maquina.

## Docs

- `docs/api.md`
- `docs/architecture.md`

## Qualidade (backend)

```bash
cd apps/api
ruff check .
black --check .
USE_SQLITE=1 pytest
```

## Endpoints principais

- `GET /api/v1/health`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `GET /api/v1/me`

## Comandos solicitados

Subir Docker:

```bash
docker compose up --build
```

Migrar banco:

```bash
docker compose exec api python manage.py migrate
```

Seed de categorias:

```bash
docker compose exec api python manage.py seed_categories
```

Abrir Swagger:

```
http://localhost:8000/api/schema/swagger-ui/
```

Iniciar app mobile:

```bash
cd apps/mobile
npm install
npm run start
```
