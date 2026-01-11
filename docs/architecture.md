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
