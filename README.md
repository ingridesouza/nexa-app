# Nexa

Nexa é um aplicativo financeiro mobile criado para ajudar pessoas comuns a **entender, organizar e decidir melhor sobre o próprio dinheiro**, sem linguagem técnica, sem julgamento e sem complexidade desnecessária.

Este repositório contém o app (React Native, também na web), a API (Django) e o
ambiente local em Docker.

Nexa é um **produto proprietário** em desenvolvimento ativo.

---

## Visão do Produto

A maioria dos aplicativos financeiros falha por um motivo simples:  
eles tratam dinheiro como um problema técnico, quando na verdade é um problema **humano**.

O Nexa nasce com uma proposta diferente:

> **Ajudar o usuário a fazer sentido do dinheiro, não a se sentir controlado por ele.**

O foco não é excesso de gráficos, números ou relatórios.  
O foco é **clareza**, **decisão** e **confiança**.

---

## Público-alvo

O Nexa é feito para pessoas que:

- não gostam de números
- sentem ansiedade ao lidar com dinheiro
- já tentaram outros apps financeiros e desistiram
- querem organização, não pressão
- querem decidir melhor no dia a dia

O sistema é projetado para **reduzir fricção e culpa**, não para aumentar cobrança.

---

## Tom e Estilo do Produto

### Linguagem
- Sempre em **português do Brasil**
- Frases curtas
- Linguagem humana
- Sem termos técnicos
- Sem jargões financeiros
- Sem inglês na interface

### Experiência
- Uma ação principal por tela
- Orientação clara do que fazer
- Microtextos de apoio
- Feedback constante
- Progressão gradual

O usuário nunca deve pensar:
> “O que eu faço agora?”

---

## O que já existe

| Área | O que a pessoa faz |
|---|---|
| Início | Vê o que sobrou, quanto está livre por dia, gastos por categoria e a previsão do próximo mês |
| Nilo | Conversa, anexa até 10 arquivos e aprova o que ele sugere gravar |
| Movimentações | Consulta por mês, busca, edita e exclui |
| Guardado | Reserva de emergência, investimentos por banco, metas e evolução |
| Cabe no mês? | Pergunta se uma compra cabe e vê a conta |
| Planejar | Limites por categoria |
| Importar | OFX, CSV, PDF e foto |
| Conta | Cadastro, login, perfil, tema claro e escuro |

Ainda **não** existe: recuperação de senha, exportação de dados, exclusão da conta
pelo app, notificações e tarefas agendadas.

---

## Arquitetura

```
app (Expo: Android, iOS e web)
        |  HTTPS + JWT (/api/v1)
API Django + DRF  ------>  PostgreSQL
        |
        +-->  serviço de IA (Claude ou DeepSeek), só com permissão da pessoa
```

```
apps/api/apps/    users, finance, imports, wealth, assistant, decision, core
apps/mobile/src/  screens, components, hooks, services, types, theme
docs/             decisões de arquitetura
scripts/          atalhos de Docker
```

- **API:** Python 3.12, Django 5.2, Django REST Framework, PostgreSQL 16. Regras
  de negócio em `services`, views finas, UUID como chave. Documentação da API em
  `/api/schema/swagger-ui/`.
- **App:** React Native 0.81, Expo 54, TypeScript, React Query.
- **Redis** está no Docker Compose, mas **nada o usa ainda**.

---

## Assistente (Nilo)

### Como foi feito

Código próprio em `apps/api/apps/assistant`, com o SDK oficial da Anthropic
(Messages API com ferramentas). Não usa framework de agentes, banco vetorial,
RAG nem treinamento próprio: o modelo lê os dados da pessoa chamando ferramentas.

| Arquivo | Papel |
|---|---|
| `services.py` | Uma rodada da conversa: anexos, ciclo de ferramentas, aprovação |
| `llm.py` | Único ponto que chama o serviço de IA |
| `prompt.py` | Instruções fixas do Nilo |
| `tools.py` | Ferramentas e seus formatos |
| `proposals.py`, `savings.py`, `statement_card.py` | Viram pedidos em cartões e gravam o aprovado |
| `validation.py` | Confere tudo o que o modelo manda |
| `progress.py` | Frases mostradas enquanto ele pensa |

Uma mensagem segue assim:

1. Os anexos são lidos, um por vez.
2. A mensagem vai ao modelo com as instruções e as ferramentas.
3. Ele consulta o que precisar, em até 8 passos.
4. O que mudaria dados vira um cartão. **Nada é gravado sem o toque em "Permitir".**
5. A resposta e os cartões aparecem na conversa.

A resposta é processada dentro da própria requisição (não há fila). Enquanto
isso, o app consulta `GET /api/v1/assistant/progress`.

### Modelos

| Chave no `.env` | Modelo | Observação |
|---|---|---|
| `ANTHROPIC_API_KEY` | `claude-haiku-5-5` | Usado quando as duas existem |
| `DEEPSEEK_API_KEY` | `deepseek-flash` | Alternativa mais limitada na leitura de anexos |

Com Claude: raciocínio adaptativo, esforço `medium`, cache de prompt, resposta em
streaming no servidor e formato estrito nas ferramentas de escrita.

### Ferramentas

Consulta (rodam na hora):

| Ferramenta | Traz |
|---|---|
| `get_month_summary` | Totais e categorias de um mês |
| `search_transactions` | Movimentações com filtros |
| `get_budgets` | Limites e quanto foi usado |
| `get_profile` | Renda, objetivos e preferências |
| `list_categories` | Categorias |
| `list_imports` | Extratos e faturas já enviados |
| `get_savings` | Reserva, investimentos e metas |

Escrita (só criam um cartão para aprovar):

| Ferramenta | Sugere |
|---|---|
| `propose_transactions` | Gasto, entrada ou dinheiro a guardar, feito ou previsto |
| `propose_categories` | Categorias de movimentações |
| `propose_budgets` | Limites do mês |
| `propose_profile_update` | Dados do perfil |
| `propose_investment` | Onde está o dinheiro guardado e o saldo |
| `propose_investment_move` | Depósito ou resgate |
| `propose_reserve_goal` | Tamanho da reserva |

Gravar um extrato anexado também passa por um cartão, criado pelo servidor.

### Leitura de anexos

| Arquivo | Como é lido |
|---|---|
| OFX e CSV | Código próprio; nada sai do servidor |
| PDF, com Claude permitido | O Claude lê o arquivo inteiro; se ele falhar, entram os leitores do Itaú e do Nubank |
| PDF, com DeepSeek permitido | Leitores próprios primeiro; o que não reconhecem vai como texto, sem documentos |
| PDF, sem permissão | Só os leitores do Itaú (extrato) e do Nubank (extrato e fatura) |
| Foto | Só com o serviço de IA permitido |

Tudo o que o modelo devolve é validado de novo pelo servidor. Linhas repetidas são reconhecidas e não são
gravadas duas vezes.

### Proteções e limites

- O modelo nunca recebe nem escolhe o usuário: o servidor filtra toda consulta.
- Texto de arquivo e de movimentação é tratado como dado, não como instrução.
- CPF, CNPJ e número de conta são ocultados dos textos enviados (não das fotos
  nem dos PDFs inteiros). O app diz isso antes de pedir a permissão.
- 10 arquivos por vez, 10 MB por arquivo, 50 páginas por PDF, foto até 7 MB.
- 60 mensagens e 30 importações por hora, por pessoa.
- Cartões não respondidos vencem em 24 horas.
- `AgentRun` guarda modelo, ferramentas, tokens e duração de cada resposta, sem o
  conteúdo da conversa.

---

## Tarefas agendadas

**Não existe nenhuma.** Não há Celery, cron nem fila. O que parece automático
acontece quando a pessoa usa o app:

- contas que se repetem, parcelas e previsão são calculadas ao abrir a tela;
- leituras de extrato não aprovadas são descartadas na mensagem seguinte.

Para lembretes, avisos de vencimento ou importação em segundo plano será preciso
criar isso (o Redis já está no ambiente).

---

## Como rodar

Requisitos: Docker e Node.js.

```bash
cp .env.example .env              # preencha os valores
./scripts/up.sh                   # API, PostgreSQL e Redis
./scripts/migrate.sh
./scripts/seed.sh                 # categorias padrão

cd apps/mobile
npm install
npm run web                       # ou npm start, para o celular
```

No celular físico, defina `EXPO_PUBLIC_API_URL` com o endereço do computador.

| Para | Comando |
|---|---|
| Ver os logs | `./scripts/logs.sh` |
| Parar | `./scripts/down.sh` |
| Testar a API | `docker compose exec api pytest` |
| Conferir a API | `docker compose exec api ruff check .` e `black --check .` |
| Conferir o app | `npm run lint` e `npx tsc --noEmit`, em `apps/mobile` |

Depois de atualizar o código: `docker compose build api`, `docker compose up -d` e
as migrações.

### Variáveis de ambiente

Todas estão em `.env.example`: segredo do Django, hosts e origens permitidas,
cookies, banco, as chaves de IA e o endereço da API para o app.

---

## Segurança e privacidade

- Sessão com JWT: 15 minutos, renovável por 7 dias. No celular fica no Secure
  Storage; na web, em cookies `HttpOnly` com proteção CSRF.
- Rotas protegidas por padrão e dados sempre filtrados pelo usuário.
- Segredos só em variáveis de ambiente; o CI procura segredos a cada push.
- O CI também roda testes, lint e análise de dependências e de código.

---

## Antes de ir para produção

- Limitar tentativas de login: **hoje não há limite**.
- Trocar o `runserver` (servidor de desenvolvimento, usado também pelo Compose de
  produção) por um servidor de aplicação.
- Colocar um proxy com TLS na frente da API.
- Usar um cache compartilhado: os limites por hora ficam na memória do processo.
- Recuperação de senha, exportação e exclusão de conta.
- Mover leitura de anexos e respostas longas para uma fila.

---

## Mais documentação

- [Decisões de arquitetura](docs/architecture.md)
- [Como contribuir](CONTRIBUTING.md): todo trabalho entra por branch e pull request
- [Regras do projeto](AGENTS.md)

## Aviso legal

Este é um software proprietário. Todo o código, marca e conceito pertencem ao
projeto Nexa. Uso, cópia ou distribuição sem autorização não são permitidos.
