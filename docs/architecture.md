# Arquitetura - Finance (fase 2A)

## Decisoes principais

- Categorias default sao globais: `user=NULL` e `is_default=true`.
- Usuario pode criar categorias proprias: `user=user` e `is_default=false`.
- Categorias default nao podem ser alteradas nem removidas.
- Transacoes sempre filtradas por usuario autenticado.
- Listagens usam o mes atual quando `start/end` nao sao informados.
- Resumo do mes retorna totais simples (entrada, saida e saldo).

## Budget (fase 3)

- Budget mensal com constraint unica por usuario, categoria e mes.
- `category=NULL` representa orcamento geral do mes.
- Valores de limite sempre positivos.
- Progresso calcula apenas despesas no mes.
- Bucket `Sem categoria` agrega despesas sem categoria.

## Decision (fase 3)

- Resposta baseada em orcamento de categoria e/ou orcamento geral.
- Se nao existe orcamento, resposta padrao permite gastar.

## Perfil do usuario

- Dados pessoais ficam no modelo User para manter simplicidade e evitar joins desnecessarios.
- Campos de perfil sao opcionais e atualizados via `/api/v1/me`.

## Fase 0 - Fundacao (ver docs/nexa-2.0/product-architecture-spec.md secao 14)

- **Dependencias atualizadas**: Django 5.0.6 -> 5.2.20 (LTS), DRF 3.15.1 -> 3.18.3,
  simplejwt 5.3.1 -> 5.5.1, drf-spectacular 0.27.2 -> 0.29.0, django-cors-headers
  4.3.1 -> 4.9.0, psycopg 3.1.18 -> 3.2.12, django-environ 0.11.2 -> 0.12.0.
  Ferramentas de dev (black, ruff, pytest, pytest-django) tambem atualizadas.
  Validado localmente: testes, lint e `pip-audit` sem vulnerabilidades conhecidas.
- **Seguranca de producao**: `nexa.settings.prod` agora recusa subir se `SECRET_KEY`,
  `DB_PASSWORD` ou `POSTGRES_PASSWORD` ficarem nos valores padrao de
  `.env.example` (falha rapido, em vez de rodar inseguro silenciosamente).
  Adicionados HSTS, `X_FRAME_OPTIONS`, cookies `HttpOnly`.
- **Docker Compose de producao**: `docker-compose.prod.yml` (override) remove a
  publicacao de porta do Postgres e do Redis no host — ficam so na rede interna
  do Compose, acessiveis apenas pelo servico `api`. Falta ainda um proxy
  reverso (depende da escolha de provedor de VPS, secao 15 do spec).
- **CI**: `backend-ci.yml` ganhou `pip-audit` (vulnerabilidades de dependencia)
  e `bandit` (analise estatica), com `bandit` configurado em `pyproject.toml`
  para ignorar `migrations/`, `tests/` e o uso esperado de `assert` do pytest.
  `mobile-ci.yml` e novo: lint (eslint) e checagem de tipos (tsc) no app
  mobile, que antes nao tinha CI nenhum. `secret-scan.yml` roda `gitleaks` no
  repositorio inteiro a cada push/PR.
- **Base de i18n**: `LANGUAGES` (pt-br, en) e `LOCALE_PATHS` configurados,
  `LocaleMiddleware` adicionado. Mensagens de validacao voltadas ao usuario em
  `finance`, `users` e `decision` (serializers e views) foram envolvidas em
  `gettext_lazy`, com traducao para ingles em `locale/en/LC_MESSAGES/django.po`.
  Arquivos `.mo` sao compilados no build da imagem Docker (`compilemessages`),
  nunca versionados. Essa e a fundacao; a traducao completa da API e do agente
  e trabalho da fase 5 (secao 13 do spec).
