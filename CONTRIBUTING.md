# Como trabalhar neste repositório

As regras de produto, código e segurança estão em [AGENTS.md](AGENTS.md).
Aqui fica o fluxo de Git.

## Branches

Nada é commitado direto no `main`. Cada frente tem a sua branch, curta, criada a
partir do `main` atualizado:

| Prefixo  | Para                         | Exemplo                        |
|----------|------------------------------|--------------------------------|
| `feat/`  | funcionalidade nova          | `feat/emergency-reserve`       |
| `fix/`   | correção                     | `fix/duplicate-import`         |
| `chore/` | manutenção, CI, dependências | `chore/github-organization`    |
| `docs/`  | só documentação              | `docs/architecture-decisions`  |

## Commits

Em inglês, no padrão [Conventional Commits](https://www.conventionalcommits.org/):
`feat(mobile): ...`, `fix(api): ...`, `docs: ...`.

## Pull requests

1. Abra o PR para `main` e preencha o modelo.
2. Espere as verificações automáticas ficarem verdes.
3. Revise e faça o merge. A branch é apagada em seguida.

Um PR resolve um assunto. Se ficou grande demais para revisar, divida.

## Verificações locais

```bash
# backend, dentro de apps/api
ruff check . && black --check . && USE_SQLITE=1 pytest

# app, dentro de apps/mobile
npm run lint && npx tsc --noEmit
```

## Segredos

O repositório é público. Tudo que é segredo fica no `.env`, que não é versionado.
Um segredo que chegou a ser commitado deve ser **trocado**: apagar o arquivo não o
remove do histórico.
