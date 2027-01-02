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

## Fase 1 - Importacao (em andamento)

- **Decisao de 05/12/2026**: o leitor de PDF usa so parsing deterministico de
  texto por enquanto (Nubank extrato, Nubank fatura, Itau extrato - formatos
  reais inspecionados). O fallback por IA/vision (secao 3.2 do spec: "as
  paginas viram imagem e a IA le a imagem em saida estruturada") fica anotado
  para depois - a autora ainda nao tem a API da Anthropic paga. A interface de
  leitor (`Reader` em `apps/imports`) deve ficar pronta para receber esse
  fallback sem precisar refatorar o pipeline: quando implementado, entra sem
  ferramentas, saida validada contra schema fixo, CPF/conta redigidos antes
  do envio, e so dispara quando o parser deterministico falhar ou o total
  nao bater com o saldo do extrato (mesma conferencia de saldo que ja se
  aplica ao caminho deterministico).
- **Decisao de 29/12/2026 (substitui a de 05/12)**: o usuario so anexa o
  arquivo; tipo, banco, titular, conta e periodo saem do proprio documento.
  Com `ANTHROPIC_API_KEY` definida, **todo PDF e foto** e lido pelo Claude
  (`claude-opus-5-6`), que passa a ser o caminho principal, por pedido da
  autora. Sem a chave, ou se a API falhar, os leitores deterministicos cobrem
  os PDFs do Nubank e do Itau. OFX e CSV nunca saem do servidor.
  - O arquivo vai **inteiro** para a Anthropic: a redacao previa de
    CPF/conta nao e possivel com o documento original. Nao guardamos o
    arquivo; o documento do titular e mascarado no servidor. A tela de envio
    avisa que ha leitura por IA. A politica de privacidade precisa citar
    esse compartilhamento antes de abrir para usuarios (LGPD), e o modelo
    exige retencao de dados de 30 dias na Anthropic.
  - A resposta nao e confiavel por si: sem ferramentas, schema fixo, cada
    valor e data revalidado, uma linha invalida recusa o arquivo todo, e o
    saldo e conferido como no caminho deterministico.
  - Cada envio pode custar: limite de 30 por hora por usuario, 50 paginas,
    foto de ate 7 MB, e o arquivo repetido e recusado antes da chamada.
  - A leitura roda dentro da requisicao. Antes de colocar um servidor de
    producao com tempo limite (ex.: gunicorn), mover para fila (Celery).
- **Web/PWA**: o token em cookie HttpOnly (troca do expo-secure-store na
  web, pendente da fase 0) continua em aberto - nao foi feito ainda.

## Sessao no app

O token de acesso vale 15 minutos. Quando um pedido volta com 401, o app renova
a sessao com o token de renovacao (7 dias; cookie HttpOnly na web) e repete o
pedido uma vez. Na web, o token CSRF e buscado sempre que faltar antes de uma
gravacao; sem isso, um cookie vencido no carregamento da pagina fazia todas as
gravacoes serem recusadas. As rotas de CSRF e de cadastro ignoram cookies de
sessao.

## Agente de conversa (Nilo)

**Decisao de 30/12/2026.** A conversa com anexos e a primeira tela do app
(`apps/assistant`, `screens/AssistantScreen.tsx`).

- **Laco proprio sobre a Messages API**, e nao um agente hospedado: cada
  escrita exige confirmacao do usuario, as ferramentas rodam sobre o nosso
  banco e o historico financeiro fica no Nexa (secoes 6 e 9 do spec).
- **Ferramentas de leitura rodam na hora; de escrita so criam um cartao**
  (`ProposedAction`). Confirmar e um endpoint separado, fora do modelo, que
  executa uma unica vez, expira em 24 h e reconfere o dono dos dados. O
  modelo nunca recebe nem escolhe `user_id`.
- **Anexar so le** (decisao de 30/12/2026, substitui o fluxo 3.5): o cartao
  mostra banco, titular, periodo, totais e cada movimentacao, e nada e gravado
  antes de "Permitir". Guardamos so a leitura, nunca o arquivo, e ela e apagada
  quando o usuario decide ou depois de 24 h. Anexar de novo substitui o cartao
  que esperava. A tela de arquivos importados leva o envio para o Nilo. O
  endpoint `POST /api/v1/imports` continua gravando direto e o app nao o usa.
- Duas linhas identicas no mesmo arquivo sao duas movimentacoes; antes eram
  contadas uma vez. Importar de novo o mesmo periodo continua sem duplicar.
- **Historico so cresce** e e reenviado como foi recebido. Trocar de provedor
  comeca um historico novo.
- **Permissao explicita** antes do primeiro envio, presa ao provedor informado
  na tela (`assistant_consent_provider`): mudar de provedor pede de novo. Sem
  permissao, anexos sao lidos apenas pelos leitores locais.
- **Limites:** 60 mensagens por hora, 8 passos por resposta, uma resposta por
  vez por conversa. `AgentRun` guarda modelo, tokens e ferramentas, sem
  conteudo.
- **Ainda fora:** resposta em fluxo (SSE), memorias, checagem automatica de
  numeros citados, cota mensal de custo, comparacao entre meses e as
  ferramentas de metas e recorrencias do spec.

### Dois provedores (30/12/2026)

`apps/core/ai.py` escolhe pelo que esta no ambiente: `ANTHROPIC_API_KEY`
(`claude-haiku-5-5`) tem preferencia; senao `DEEPSEEK_API_KEY`
(`deepseek-flash`), pelo endpoint compativel com a Anthropic, com o mesmo SDK.
A DeepSeek entrou porque a autora ja tinha a chave.

- **Telas com conteudo (30/12/2026):** Inicio, Planejar, Perfil, "Posso
  gastar?" e Movimentacoes leem `GET /api/v1/summary/insights`, calculado no
  servidor a partir das movimentacoes do usuario. Sem mes informado, abre no
  ultimo mes com dados, porque extratos costumam ser de meses anteriores.
  Transferencias e pagamentos de fatura nao contam como entrada nem gasto.
  Nenhuma tela mostra valor de exemplo: sem dados, diz o que vai aparecer.

- **Modelo do Claude (30/12/2026):** `claude-haiku-5-5`, na conversa e na
  leitura de anexos, a pedido da autora, pelo custo (US$ 0,10 / 0,50 por
  milhao de tokens ate 100 mil tokens de entrada; cinco vezes isso acima).
  Substitui o `claude-opus-5-6` citado na decisao de 29/12. Nao tem modelo
  reserva no servidor: uma recusa vira aviso ao usuario. A qualidade ainda
  precisa ser medida com a chave real.

- A DeepSeek nao recebe o PDF na requisicao. Os leitores locais tentam
  primeiro; so se nao reconhecerem o layout, ou nao acharem movimentacao, o
  texto e enviado, com CPF e conta ocultados (`apps/core/redact.py`). Fotos
  vao como estao.
- **Risco aceito para esta fase:** os dados vao para servidores na China e a
  politica da empresa permite usa-los para treinar modelos. A tela de
  permissao diz isso. Antes de abrir o app a outras pessoas, rever o
  provedor e a LGPD (transferencia internacional) com um profissional.

## Tabs

Início, Movimentações, Nilo (center), Planejar, Perfil. "Posso gastar?" opens on
top of the tabs from Início. A wealth tab (accounts, cards, investments, debts)
is left for later, since we do not have that data yet.

## Categories, forecast and alerts (computed on our server)

- Imported movements get a category from `finance/categorize.py`: first what the
  person already chose for the same place, then common Brazilian merchant words.
  No outside service is involved, so it works without Nilo's permission.
  Unknown places stay without category instead of being guessed.
- A correction can be applied to every movement of the same place, and later
  imports learn from it.
- `finance/outlook.py` reads installments ("Parcela 2/10") from descriptions and
  adds them to repeating charges to show what next month already has spoken for.
  It is a floor, not a full forecast: everyday spending is not predicted.
- Alerts are limited to two checks that can be explained: the same place and
  amount twice on one day, and a single monthly charge that went up.
- Receiving a card bill payment on the card is not income.
- "Today you can spend" exists only for the running month, sets aside usual bills
  not yet charged, and always shows the date of the last movement, because
  imported data can be days old. It does not know account balances.

## Nunca repetir uma movimentacao (30/12/2026)

- `finance/duplicates.py` is the only comparison, used by statements, Nilo and the
  manual form: income or expense, amount, date, time, institution and account,
  and who paid or received. One existing movement stands for one incoming line,
  so two equal purchases on a day stay two.
- Between two bank lines the date and the name must agree. When one side was
  typed by hand, the same amount on the same day is enough (a bank never words it
  as the person did), or a day apart if the names agree.
- A statement line that matches something typed takes it over (account, bank
  text, date) instead of creating another; the person's words and category stay,
  and the confirmation card lists each of these.
- Typing something that looks repeated asks first (HTTP 409, then
  `confirm_duplicate`). Nilo gets the same refusal from its tool.

## Quem pagou, categoria e datas (30/12/2026)

- The app shows who was paid and how ("Pix enviado"); the bank's line is kept
  unchanged in `original_description`. `tidy_descriptions` applies this to old rows.
- Investment applications and redemptions are transfers, not spending.
- Category order: what the person chose before, merchant words, then the
  suggestion from the AI reading, accepted only if the category exists. The rest
  is asked one place at a time (tap) or through Nilo (by message).
- The server runs on America/Sao_Paulo: a movement belongs to the day it
  happened for the person. Migration `finance/0007` kept the dates already saved.

## Identidade visual (31/12/2026)

Replaces the emerald palette of the day before, which was rejected. The model is a
reference chosen by the product owner: a light, airy screen with one soft wash of color.

- Off-white page, white cards with large corners, no borders.
- Ink (near black) does the actions: buttons, chosen filter, active tab. In the dark
  theme violet takes its place.
- Color comes from the pink, violet and blue gradient (`components/Aurora.tsx`), used
  behind the main number, the welcome and sign-in screens and Nilo, and from data:
  each category keeps one color and one icon (`utils/categoryColor.ts`).
- Inter Tight for all text, through `components/Text.tsx`, which picks the face from the
  weight. It replaces Outfit and Work Sans. Caveat stays only in the brand name.
- Thin line icons (Feather and Ionicons, already in `@expo/vector-icons`).
- Colors and gradients live in `theme/tokens.ts`.

## Reserva de emergência, investimentos e bancos (31/12/2026)

App `apps.wealth`, em `/api/v1/wealth`.

- **O saldo guardado é informado pela pessoa.** Extratos mostram aplicações e
  resgates, mas não o saldo da caixinha ou do CDB. Por isso cada investimento tem
  um saldo e a data em que ele foi informado (`balance_on`).
- **Movimento anterior à data do saldo é só histórico.** O saldo informado já o
  inclui; somar de novo contaria duas vezes. Movimentos da data em diante alteram o
  saldo.
- **Linhas do extrato não são duplicadas.** A aplicação ou o resgate continua sendo
  a mesma movimentação (`TRANSFER`, fora dos gastos). A pessoa só diz para onde foi
  ou de onde saiu, e o movimento aponta para ela (um para um).
- **Reserva é uma marca no investimento**, não um lugar à parte: caixinha, Tesouro
  ou poupança podem contar juntos, em bancos diferentes.
- **Meta:** um valor escolhido, ou N meses (padrão 6) vezes a média de gastos dos
  três últimos meses completos. Sem gastos registrados, não há meta calculada.
- **Banco é o nome da instituição** comparado sem acentos, maiúsculas e espaços
  extras. Não há tabela de bancos: contas, cartões e investimentos com o mesmo nome
  aparecem juntos.
- **O Nilo** lê (`get_savings`) e só propõe cadastro, movimento e meta; nada é
  gravado sem a permissão da pessoa. Ele não indica onde investir.

## Acompanhamento do que foi guardado (31/12/2026)

- **Só o saldo informado é gravado** (`BalanceRecord`, um por dia). O valor em um
  dia é o último saldo informado até ali, somado aos movimentos registrados depois
  dele. Assim, desfazer um movimento corrige o gráfico sem reescrever histórico.
- **Rendimento** é a diferença entre um saldo informado e o que havia antes. Quem
  corrige um erro de digitação marca isso, e a diferença não conta.
- **Saldo antigo:** depois de 30 dias sem informar, a tela pede atualização.
- **Acesso ao dinheiro** (na hora, em dias, no vencimento) é informado pela pessoa.
  A reserva continua somando tudo, mas avisa quanto não sai na hora.
- **Plano:** valor por mês para chegar em 6 meses, 1 ou 2 anos; data estimada no
  ritmo dos últimos 90 dias e na sobra média (renda menos gasto).
- **Destino sugerido** para linhas do extrato: o mesmo da última linha com a mesma
  descrição no mesmo banco. Só é aplicado com um toque da pessoa.
- **Avisos de confirmação** aparecem no topo do app e somem em 5 segundos (o
  Material Design indica de 4 a 10). Erros continuam perto do campo. Notificação do
  aparelho fica reservada para o que acontece com o app fechado.

## Fontes, anexos e linguagem (31/12/2026)

- **Fontes:** as de texto são reduzidas ao português (`apps/mobile/assets/fonts`),
  de 1,17 MB para 356 KB. Na web o app pede cada fonte ao navegador e só sai do
  carregamento quando elas chegam, para nunca mostrar a fonte reserva.
- **Degradê:** a camada de cor termina 2 px antes do esmaecimento. Sem isso o
  navegador repete o degradê na última linha de pixels e aparece um risco.
- **Anexos:** os arquivos esperam na barra de digitação e só saem no envio, até 10
  por mensagem. Cada um vira um cartão; o Nilo responde uma vez. "Gravar os N
  arquivos" grava um depois do outro, e cada gravação é comparada com o que já
  existe, então períodos sobrepostos não duplicam.
- **Linguagem:** o app fala do que está disponível (total do mês e média livre por
  dia), não de quanto "dá para gastar". O Nilo afirma o que leu e pergunta direto.

## Previsto, progresso, meses e próxima meta (31/12/2026)

- **Gasto previsto** é um lançamento anotado antes de acontecer. Entra na previsão
  do mês dele e não conta como gasto antes da data. Quando o extrato traz o mesmo
  valor no mesmo mês, a linha do banco confirma o previsto (cartão "Confirma o que
  você anotou"), sem duplicar.
- **Para guardar** (`set_aside`): dinheiro que a pessoa vai para a reserva ou para
  outra conta dela. Não é gasto, mas sai do disponível. O depósito só é registrado
  quando ela diz que foi feito.
- **Progresso do Nilo:** as frases vêm das etapas reais do turno (arquivo sendo
  lido, ferramenta usada). O app consulta `GET /assistant/progress` enquanto espera.
  Nunca levam nomes ou valores. Escolhido no lugar de streaming por ser simples e
  funcionar igual na web e no celular.
- **Movimentações** são agrupadas por mês, com entradas e saídas de cada um. O mês
  atual e os previstos começam abertos.
- **Próxima meta:** ao bater a meta da reserva, o alvo passa para o próximo tamanho
  (3, 6, 12 meses) e a anterior aparece como batida. Em um investimento, o app
  oferece valores para a próxima e guarda a que foi atingida.
- **Correção manual:** qualquer movimentação pode ser editada ou excluída por toque,
  sem usar o Nilo. Em linhas de extrato só nome e categoria mudam: valor e data são
  os do banco.
- **Cabe no mês?** responde pelo que está livre (renda menos o que saiu e o que está
  comprometido), com os mesmos números da tela inicial, e mostra a conta. Mais da
  metade do livre é "aperta". Sem renda nem limite, diz que não sabe, em vez de
  aprovar.
