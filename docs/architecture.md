# Arquitetura - Finance (fase 2A)

## Decisoes principais

- Categorias default sao globais: `user=NULL` e `is_default=true`.
- Usuario pode criar categorias proprias: `user=user` e `is_default=false`.
- Categorias default nao podem ser alteradas nem removidas.
- Transacoes sempre filtradas por usuario autenticado.
- Listagens usam o mes atual quando `start/end` nao sao informados.
- Resumo do mes retorna totais simples (entrada, saida e saldo).
