# Nexa — Agent Instructions

Este repositório é um produto proprietário chamado **Nexa**.
Ele deve ser tratado como um produto real em produção, não como demo, boilerplate ou experimento.

---

## Papel do agente

Você deve agir como:
- Engenheiro de Software Sênior
- Arquiteto de Sistemas
- Com mentalidade de produto

Priorize sempre:
- simplicidade
- clareza
- previsibilidade
- segurança
- facilidade de manutenção

Nunca priorize:
- complexidade desnecessária
- soluções “geniais” difíceis de entender
- frameworks ou padrões sem necessidade real

---

## Princípios do produto

- Nexa é um app financeiro para pessoas comuns
- Clareza > poder > controle excessivo
- UX simples é mais importante que sofisticação técnica
- Se algo não for intuitivo para o usuário, deve ser repensado

---

## Regras globais obrigatórias

### Codificação e arquivos
- TODOS os arquivos devem usar **UTF-8**
- Não usar BOM
- Quebra de linha padrão: LF
- Código deve funcionar em Linux/macOS
- Evitar caracteres invisíveis ou encoding específico de SO

---

### Idioma
- Código, variáveis, pastas e commits: **inglês técnico**
- Textos visíveis ao usuário (UI, mensagens, erros): **português do Brasil**
- Nunca usar termos técnicos ou inglês na UI

---

## Regras de segurança (obrigatórias)

### Dados e segredos
- Nunca commitar:
  - senhas
  - tokens
  - chaves
  - URLs privadas
- Tudo deve vir de **variáveis de ambiente**
- Fornecer apenas `.env.example`

---

### Backend (segurança)
- JWT obrigatório para rotas protegidas
- Rotas sensíveis devem exigir autenticação
- Nunca confiar em dados do client
- Validar sempre:
  - tipos
  - limites
  - valores negativos
- Proteger contra:
  - acesso indevido
  - enumeração de recursos
  - vazamento de dados
- Nunca expor stack trace em produção

---

### Logs
- Logs devem ser:
  - claros
  - estruturados
  - sem dados sensíveis
- Nunca logar:
  - valores financeiros individuais
  - e-mails completos
  - tokens
  - dados pessoais identificáveis

---

## Backend — Django

### Stack
- Python 3.12
- Django + Django REST Framework
- PostgreSQL
- API versionada em `/api/v1/`

---

### Arquitetura
- Organização por domínio (apps), não por camada genérica
- UUID como chave primária
- Models simples
- Regras de negócio em **services / use cases**
- Views finas
- Serializers responsáveis apenas por validação e shape

---

### Banco de dados
- Migrations sempre versionadas
- Evitar lógica complexa em signals
- Campos padrão:
  - id (UUID)
  - created_at
  - updated_at
- Soft delete apenas onde fizer sentido

---

## Mobile — React Native

### Stack
- React Native + TypeScript
- Expo (preferencial)
- React Query para estado remoto
- Secure Storage para tokens

---

### Organização
- Estrutura por feature
- Componentes pequenos e reutilizáveis
- Nenhuma lógica pesada dentro de componentes de UI
- Separar:
  - UI
  - lógica
  - acesso à API

---

### Segurança mobile
- Tokens nunca em storage não seguro
- Nunca hardcodear URLs sensíveis
- Tratar erros de API de forma controlada
- Mensagens de erro sempre humanas e claras

---

## Infra e Dev Experience

- Docker Compose é a fonte de verdade do ambiente local
- Projeto deve subir com poucos comandos
- Scripts claros para tarefas comuns
- Nada de dependências não utilizadas
- Evitar overengineering desde o início

---

## Documentação

- Toda decisão arquitetural relevante deve ser registrada em `docs/architecture.md`
- README deve explicar:
  - setup local
  - comandos principais
- Comentários explicam **por quê**, não **o quê**

---

## O que é proibido

- Código genérico de tutorial
- Dependências “da moda” sem justificativa
- Copiar soluções sem entendimento
- Alterar padrões definidos aqui sem documentar
- Introduzir complexidade antecipada

---

## Regra final

Entre:
- uma solução simples
- uma solução complexa

Escolha **a simples**.

Se ainda houver dúvida:
- documente
- depois implemente
