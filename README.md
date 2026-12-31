# Nexa

Nexa é um aplicativo financeiro mobile criado para ajudar pessoas comuns a **entender, organizar e decidir melhor sobre o próprio dinheiro**, sem linguagem técnica, sem julgamento e sem complexidade desnecessária.

Este repositório contém a **base completa do sistema**, incluindo:
- aplicativo mobile (React Native)
- backend (Django + API REST)
- infraestrutura local com Docker
- arquitetura preparada para crescimento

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

## Funcionalidades Principais (MVP)

### Onboarding
- Explica o que o Nexa faz em poucas telas
- Uma ideia por tela
- Sem cadastro obrigatório imediato

---

### Cadastro e Autenticação
- Cadastro simples
- Login com e-mail e senha
- Recuperação de senha
- Autenticação via JWT
- Dados sempre protegidos

---

### Primeira Configuração Guiada
- Processo em etapas
- Definição de meta simples
- Renda aproximada
- Preferências iniciais
- Nunca tudo de uma vez

---

### Tela Inicial (Início)
A tela mais importante do app.

Mostra de forma simples:
- como está o mês
- quanto entrou
- quanto saiu
- quanto ainda pode gastar

Ações principais:
- Registrar gasto
- Registrar entrada

Sem gráficos complexos.

---

### Registro de Movimentações
- Registro rápido e direto
- Valor
- Tipo (entrada ou saída)
- Categoria
- Data
- Observação opcional

Sempre com mensagens tranquilizadoras:
> “Não precisa ser perfeito. Dá pra editar depois.”

---

### Planejamento
- Orçamento por categoria
- Feedback visual simples
- Linguagem clara

Exemplo:
> “Você já usou 65% do que planejou.”

Sem planilhas, sem termos técnicos.

---

### Modo Decisão
Funcionalidade central do Nexa.

Pergunta direta:
> “Posso gastar isso agora?”

Resposta clara:
- Sim / Melhor esperar
- Explicação curta
- Linguagem humana
- Sem números complexos

---

### Entender Melhor
Conteúdos curtos organizados por situação:
- Estou apertado
- Quero me organizar
- Quero pensar no futuro

Educação financeira leve, prática e contextual.

---

### Perfil e Configurações
- Dados do usuário
- Preferências
- Privacidade em destaque
- Exportação de dados (planejada)
- Exclusão de conta clara e acessível

Nada escondido.

---

## Arquitetura do Sistema

### Visão Geral

O Nexa é organizado como um **monorepo**, preparado para escalar.

- /apps
- /api -> Backend (Django + DRF)
- /mobile -> App mobile (React Native)
- /infra -> Docker, serviços e scripts
- /docs -> Documentação e decisões
- /scripts -> Scripts auxiliares

---

### Backend (API)

- Python 3.12
- Django + Django REST Framework
- PostgreSQL
- API REST versionada (`/api/v1`)
- Autenticação JWT
- Swagger/OpenAPI
- Arquitetura modular por domínio

Principais domínios:
- users
- finance (transações, categorias, orçamento)
- decision (modo decisão)
- education (conteúdos)
- core (componentes compartilhados)

Regras de negócio ficam fora das views, em services/use cases.

---

### Mobile

- React Native com TypeScript
- Expo
- Navegação por abas
- React Query para estado remoto
- Secure Storage para tokens
- Componentes reutilizáveis
- Design system simples

---

### Infraestrutura

- Docker Compose para ambiente local
- Serviços:
  - API
  - PostgreSQL
  - Redis
- Preparado para:
  - tarefas assíncronas (Celery)
  - escalabilidade futura

---

## Assistente (Nilo)

A conversa é a primeira tela do app. O usuário conversa e anexa extratos,
faturas e comprovantes; o Nilo lê, responde com base nos dados dele e sugere
registros, categorias, limites e dados de perfil. **Nada é alterado sem o
toque em "Permitir".**

Para ligar, defina no `.env` uma das chaves e suba a API:

```
ANTHROPIC_API_KEY=   # Claude
DEEPSEEK_API_KEY=    # DeepSeek
```

Depois de atualizar o código: `docker compose build api`, `docker compose up -d`
e as migrações (`manage.py migrate`). A conta do provedor precisa ter saldo.

---

## Segurança e Privacidade

- Dados financeiros tratados como sensíveis
- Nenhum segredo versionado
- Variáveis de ambiente obrigatórias
- Logs sem dados pessoais
- JWT para rotas protegidas
- Validações rigorosas no backend

Privacidade é tratada como **requisito básico**, não como diferencial.

---

## Expansão Futura

A arquitetura do Nexa já considera:

- múltiplas contas por usuário
- relatórios mais avançados (sem perder simplicidade)
- notificações inteligentes
- sincronização automática
- novas fontes de renda/gastos
- planos pagos
- features premium
- integrações externas

Nada disso é antecipado no código sem necessidade, mas o caminho está preparado.

---

## Filosofia de Desenvolvimento

- Código simples > código esperto
- Clareza > abstração
- Manutenção > performance prematura
- Produto real > demo bonita

Se algo parecer complexo demais para o usuário, deve ser simplificado.
Se algo parecer complexo demais no código, deve ser reavaliado.

---

## Status do Projeto

O Nexa está em desenvolvimento ativo.

Este repositório representa a **base técnica inicial** do produto e será expandido continuamente conforme o produto evolui.

---

## Aviso Legal

Este é um software proprietário.
Todo o código, marca e conceito pertencem ao projeto Nexa.
Uso, cópia ou distribuição sem autorização não são permitidos.

## Como contribuir

Todo trabalho entra por branch e pull request: veja [CONTRIBUTING.md](CONTRIBUTING.md).
