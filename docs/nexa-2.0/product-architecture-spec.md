# Nexa 2.0 — Produto, arquitetura e interface

Dec 2, 2026 · @Ingride de Souza Lima

## 1. Visão e escopo

O Nexa 2.0 elimina o lançamento manual de gastos: o usuário envia extratos e faturas, e um agente de IA organiza o mês, responde em conversa e recomenda ajustes. O app continua simples para quem usa; a parte avançada fica na camada do agente.

**O grande diferencial**

O Nexa não é mais um app que mostra para onde o dinheiro foi. Ele transforma as regras que a pessoa já tem com o próprio dinheiro num plano que roda sozinho, do salário ao fechamento do mês, com cada número conferido com o banco.

*Frase de posicionamento: "O Nexa transforma seus extratos num plano: quanto você pode gastar esta semana, o que fazer quando o salário cai e por quê, com cada número conferido."*

**Por que isso diferencia.** Em 2026, categorizar com IA e conversar com um assistente já é comum. Os apps de controle sincronizam contas pelo Open Finance e categorizam sozinhos ([fonte](https://techload.com.br/app-controle-financeiro/)). Há assistentes por chat e WhatsApp, e os próprios bancos têm IA ([fonte](https://plusdin.com.br/melhor-ia-para-financas-pessoais/)). Todos respondem bem a "quanto eu gastei?". Quase nenhum responde "o que eu faço agora, seguindo as minhas regras?" mostrando a prova.

**Os três pilares**

1. **O seu método, executado.** O app trabalha no ciclo de salário a salário, não no mês do calendário. Aplica as regras que a pessoa define: ordem do dia do salário (3.8), mesada semanal (3.9), reserva com uso restrito e reposição (3.10), espera antes de compras grandes (3.11). Os outros apps registram o passado; o Nexa planeja a semana.
2. **Número com prova.** Cada extrato bate com o saldo do banco (3.7), todo número abre as transações que o formam e o Nilo só cita valores que vieram de consulta (seção 6), com teste no CI (seção 11). Confiança é requisito medido, não promessa.
3. **Do lado de quem usa.** O Nexa não vende crédito nem produto financeiro. Recomenda com uma ordem fixa de prioridade: evitar juros, pagar as contas fixas, proteger a reserva, cumprir as metas e só então o gasto livre. O app de um banco não tem essa independência.

Um nicho reforça os três: quem é MEI e separa PJ de PF (3.13), caso que a maioria dos apps pessoais não trata.

**Como o diferencial aparece no uso**

| Momento | O que a pessoa vê |
| --- | --- |
| Segunda de manhã | "Pode gastar R$ 87 até domingo", com a conta completa ao tocar |
| Dia do salário | O plano na ordem dela: reserva, contas, mesada, cada passo confirmado pelo extrato |
| Antes de comprar | "Pode, e a semana fica com R$ 42" ou "Melhor esperar o salário", com o motivo |
| Fim do mês | Fechamento em menos de 15 minutos e relatório pronto |

**O que não é diferencial.** Categorização com IA, chat, gráficos e alertas precisam existir e funcionar bem, mas o mercado já tem. Não são o motivo para alguém trocar de app.

**Como saber se o diferencial é real.** Pelas métricas abaixo: tempo para fechar o mês, 100% dos extratos conferidos, zero número errado do Nilo e semanas dentro da mesada.

**Para o portfólio,** o diferencial técnico é a engenharia por trás da confiança: agente com ferramentas e confirmação fora do modelo, guardrails testados, avaliações no CI e conciliação de saldo.

**Visão da v2: finanças compartilhadas**

Na v2, um casal ou uma casa usa o Nexa junto: regras e mesada em comum para os gastos da casa, e cada pessoa vê sua parte sem expor o resto da vida financeira. A pergunta "posso gastar?" passa a valer também para o dinheiro da casa.

- **Casa e membros.** Uma casa tem dois ou mais membros. Cada um mantém as próprias contas privadas e escolhe o que compartilhar: contas, categorias, metas ou transações avulsas.
- **Divisão.** Cada gasto da casa segue uma regra: metade para cada um, proporcional à renda ou valor fixo por pessoa. Na divisão proporcional, o app calcula a parte de cada um sem mostrar a renda do outro.
- **Acerto.** O app mantém quanto cada um pagou e quanto deveria ter pago, e no fim do ciclo mostra o valor do Pix de acerto.
- **Mesada da casa.** Um valor semanal para mercado, contas variáveis e lazer juntos, separado da mesada individual de cada um.
- **Metas em comum.** Viagem, entrada de imóvel ou reserva da casa, com a contribuição de cada um visível.
- **Decisão a dois.** "Posso gastar?" para um gasto da casa usa o orçamento comum. Compras grandes da casa entram numa lista de espera compartilhada e pedem a confirmação do outro membro.
- **Nilo da casa.** Responde sobre os dados compartilhados e nunca revela o que um membro não compartilhou.
- **Saída.** Quem sai da casa leva seus dados; o histórico compartilhado fica com o acerto final registrado.

**O que a v1 já faz para não fechar essa porta.** Toda consulta passa por um escopo de dono resolvido no servidor (hoje, sempre o próprio usuário), em vez de filtrar por usuário espalhado no código. Transações guardam quem pagou separado de quem é dono da conta, como já prevê a regra de despesa dividida (3.19).

**Depende de** abrir o app a outras pessoas (fase 8): MFA, revisão de LGPD e matriz de autorização estendida para membros de uma casa, com teste de que um membro nunca lê o que não foi compartilhado.

**Ponto de partida** (repositório `ingridesouza/nexa-app`, último commit em 28/02/2026)

- Backend em Django 5.0.6, DRF e JWT, com Postgres e Redis no Docker Compose. Domínios: `users`, `finance`, `decision`, `education`, `core`.
- App React Native com Expo 54 e React Query. Fluxos existentes: onboarding de 3 telas de apresentação, cadastro e registro manual de movimentação em 3 passos.
- `finance` tem `Category`, `Transaction` e `Budget`. `decision` compara o gasto com o orçamento.
- Lacunas: não há conta bancária, origem da transação, importação, agente nem memória. O onboarding só grava "já viu" no celular.

**Objetivos**

1. Importar extratos e faturas (CSV e OFX primeiro, PDF depois) e gerar as transações sem digitação.
2. Mostrar o mês organizado: entradas, saídas, categorias, saldo por conta, fatura e quanto sobra por semana.
3. Oferecer um chat com anexos e ferramentas que consultam os dados reais do usuário.
4. Trocar o onboarding por um questionário guiado, sem agente, que termina com um diagnóstico confirmado pelo usuário e preenche o perfil financeiro.
5. Servir como projeto de demonstração de agentes, tool calling, memória e RAG, com avaliação mensurável.
6. Funcionar em mais de um idioma, escolhido pelo usuário, inclusive nas respostas do agente (seção 13).

**Fora do escopo da v1** (proposta)

- Sincronização automática via Open Finance. Fica para uma fase opcional, só para a autora, por meio de um agregador autorizado (seções 4 e 14).
- Recomendação de investimento e questões de imposto: o app é de organização de orçamento.
- Pagamentos, multimoeda e planos pagos.

**Plataformas e público inicial** (decididos em 2 de dezembro de 2026)

- A web é a plataforma principal, instalável como PWA. No iPhone, o Safari permite adicionar o site à tela de início e abri-lo como app, sem a conta de desenvolvedor Apple (US$ 99 por ano).
- O app Android na Play Store é um extra, com taxa única de US$ 25 informada pela autora; as regras de publicação para contas novas precisam ser conferidas na hora de publicar.
- A base atual em Expo pode exportar para web, mas isso precisa ser verificado na fase 0: o armazenamento seguro do token (`expo-secure-store`) não existe na web. Lá o token deve ir em cookie `HttpOnly` com proteção contra CSRF, e não em `localStorage`.
- O público inicial é só a autora: sem cadastro aberto. O código segue público como portfólio, sem dados reais e sem segredos no repositório.

**Métricas de sucesso**

O 2.0 dá certo se fechar o mês ficar rápido, os números forem confiáveis e o dinheiro da autora mudar de comportamento. As metas marcadas "linha de base" são definidas depois da primeira medição.

| Métrica | Como se mede | Meta da v1 |
| --- | --- | --- |
| Tempo para fechar o mês | Do primeiro extrato enviado ao fechamento (3.17), registrado pelo app | Menos de 15 minutos |
| Extratos com saldo conferido | Extratos cuja soma bate com saldo inicial e final | 100% |
| Transações sem revisão | Transações categorizadas acima do limiar | Linha de base na fase 2 |
| Categorias certas | Amostra mensal de 50 transações conferida pela autora | Linha de base na fase 2 |
| Números do Nilo corretos | Avaliação da seção 11 | 100% iguais ao banco |
| Semanas dentro da mesada | Semanas do ciclo sem excesso | Acompanhar, sem meta fixa |
| Dias no cheque especial | Dias com saldo negativo em conta corrente | Zero |
| Reserva | Valor contra o mínimo e o completo | Seguir o plano de aportes |
| Recomendações úteis | Cartões marcados como úteis sobre os que tiveram resposta | Acima de 60% |
| Custo de IA | Custo mensal no provedor por usuário | Abaixo do teto definido (seção 9) |

**Pronto para a v1** quando a autora fechar 3 ciclos seguidos só pelo app, sem planilha nem chat externo, com todos os extratos conferidos e sem número errado do Nilo nas avaliações.

## 2. Usuário e princípios de produto

O Nexa continua feito para pessoas comuns que se perdem nos próprios números e querem organização sem culpa. O primeiro usuário real é a autora do projeto, que já organiza as finanças por extratos mensais; o que ela faz hoje manualmente é o fluxo que o app automatiza.

**Princípios herdados do README e do AGENTS.md** (não mudam)

- Português do Brasil é o idioma padrão, com frases curtas e sem jargão. Outros idiomas vêm por arquivos de tradução (seção 13), e a regra "sem inglês na interface" do AGENTS.md passa a ser "nenhum texto fixo no código".
- Uma ação principal por tela, com orientação clara do que fazer.
- Tom tranquilizador, sem cobrança nem julgamento.
- Código e commits em inglês técnico; simples antes de esperto.

**Princípios novos do 2.0**

1. **Número vem de consulta.** O agente nunca escreve um valor que não tenha saído de uma ferramenta sobre o banco. Sem o dado, ele diz que não sabe.
2. **O usuário decide.** Toda ação que grava ou altera dados mostra o que vai mudar e espera confirmação.
3. **Revisar só o incerto.** A importação pede atenção apenas nas transações em que a IA ficou em dúvida.
4. **O usuário vê e apaga o que o app sabe dele.** Perfil, regras e memórias ficam visíveis, editáveis e removíveis.
5. **Orientação, não consultoria.** O app recomenda com base nos dados de orçamento do usuário, mas não recomenda investimento nem orienta sobre imposto; nesses casos encaminha para um profissional.

**Jornada do ciclo**

O app gira em torno de um ciclo que começa no recebimento e se repete todo mês. Cada momento tem uma tela e um número principal.

1. **Recebimento.** A renda entra, o app monta o plano do salário (3.8) e a pessoa faz as transferências: reserva, contas fixas, contas de apoio e mesada.
2. **Semana.** O Início mostra quanto ainda pode gastar na semana (3.9). Gastos chegam por importação ou registro à mão; avisos aparecem só quando há fato e ação (3.16).
3. **Antes de comprar.** O modo Decisão responde com a mesada e as regras pessoais; acima do limite, a compra vai para a lista de espera (3.11).
4. **Imprevisto.** Retirada da reserva com motivo, e reposição marcada para o próximo recebimento (3.10).
5. **Fim do ciclo.** A pessoa envia os extratos e a fatura, revisa só o incerto, fecha o mês e recebe o relatório (3.17). O relatório alimenta o plano do ciclo seguinte, e a jornada recomeça no passo 1.

## 3. Fluxos principais

Os fluxos 3.1 a 3.6 trazem os dados para dentro do app: importação e revisão são o núcleo, e chat e onboarding reaproveitam as mesmas funções. Os itens 3.7 a 3.19 são as regras financeiras que transformam esses dados em mês organizado, planejamento e avisos.

**3.1 Onboarding guiado** (substitui as telas 2 e 3 atuais; a tela de boas-vindas fica)

1. A primeira pergunta é o idioma, mostrada em todos os idiomas disponíveis (seção 13).
2. O app faz perguntas diretas, uma por tela, com resposta de escolha, número ou data. A ordem e as perguntas condicionais seguem regras fixas no app (por exemplo, só pergunta o dia do recebimento a quem informou renda). Nenhuma IA participa dessa etapa, então ela não gasta token.
3. Campos obrigatórios: renda mensal e dia do recebimento, contas (nome e tipo), meta principal, reserva atual, gastos fixos conhecidos e regras pessoais (por exemplo, "compra acima de R$ 100 espera 48 horas"). Um campo opcional de texto livre ("algo mais que devo saber?") cobre o que o questionário não previu.
4. No fim, uma única chamada de IA, sem ferramentas e com saída estruturada, recebe as respostas e devolve um diagnóstico em linguagem simples: resumo da situação, pontos de atenção, sugestão de orçamento por categoria e de valor para a reserva, e os campos do perfil já organizados.
5. O usuário lê o diagnóstico, corrige o que quiser e confirma. Só depois da confirmação o servidor grava o perfil (`FinancialProfile`); antes disso as respostas ficam como rascunho.
6. Sem IA disponível (sem chave ou sem cota), o app grava o perfil com as respostas e mostra um resumo montado por regras, sem o diagnóstico.
7. O usuário pode pular e retomar depois; o rascunho fica salvo no servidor.

**3.2 Importação de extrato ou fatura**

1. O usuário escolhe a conta e envia o arquivo, pela tela Importar ou pelo chat.
2. A API cria uma `Import` com status "recebido" e responde na hora; o processamento é assíncrono.
3. Leitura: CSV e OFX por leitor determinístico; PDF, o formato mais comum nos bancos, por leitor de texto e tabela de cada banco, com IA em saída estruturada só quando o layout não é reconhecido. O total dos lançamentos precisa bater com o saldo inicial e o final do extrato; se não bater, vai para revisão. Se o texto do PDF vem ilegível, como já aconteceu com um extrato do Nubank, as páginas viram imagem e a IA lê a imagem em saída estruturada, com a mesma conferência de saldo. PDF escaneado de papel fica fora da primeira versão.
4. Normalização: data, valor com sinal, descrição original e identificador externo quando existir.
5. Deduplicação por conta e identificador externo; sem identificador, por hash de conta, data, valor e descrição.
6. Detecção de transferência entre contas do próprio usuário e de pagamento de fatura, que não contam como gasto.
7. Categorização em três níveis: regras do usuário, depois memória de estabelecimentos, depois IA apenas no que sobrou, com nível de confiança.
8. O resultado traz os contadores (novas, duplicadas, transferências, a revisar) e o usuário é avisado.

**3.3 Revisão**

1. Entram na fila só as transações com confiança abaixo de um limiar. O valor inicial é 0,8 e deve ser calibrado com as avaliações da seção 11.
2. Cada item mostra a sugestão da IA; o usuário aceita ou troca a categoria.
3. Ao trocar, o app oferece "sempre que aparecer isto", que cria uma regra para os próximos meses.

**3.4 Mês organizado**

1. O resumo mensal é recalculado a cada importação ou edição.
2. Mostra entradas, saídas, gasto por categoria, saldo por conta, faturas abertas e quanto sobra por semana.
3. A sobra semanal é a sobra livre dividida pelas semanas até o próximo recebimento; a fórmula é configurável no perfil.

**3.5 Chat com anexo**

1. O usuário conversa e anexa arquivos na mesma tela.
2. Um anexo dispara o fluxo 3.2; o agente responde com o resumo da importação e os itens a revisar.
3. Perguntas ("quanto gastei com delivery em novembro?") são respondidas com ferramentas de consulta.
4. Pedidos que alteram dados (recategorizar, criar orçamento) mostram a mudança e esperam confirmação.

**3.6 Modo decisão** (já existe, ganha dados reais)

1. O usuário pergunta "posso gastar isso agora?" com valor e categoria.
2. A resposta usa orçamento, sobra semanal e as regras pessoais (espera, teto por compra).
3. Saída: "Pode gastar" ou "Melhor esperar", com um motivo curto em linguagem simples.

**3.7 Contas, cartão, faturas e parcelas**

O mês só fecha certo se cada conta tiver papel e ciclo definidos. Sem isso, o mesmo dinheiro aparece duas vezes ou some.

| Tipo de conta | O que o app guarda | Como entra no mês |
| --- | --- | --- |
| Conta corrente | Instituição, papel (PF ou PJ), saldo informado pelo extrato | Gastos e entradas na data do lançamento |
| Cartão de crédito | Dia de fechamento, dia de vencimento, conta que paga a fatura, limite (só informativo) | Gastos na data da compra; a fatura é o compromisso de pagamento |
| Reserva | Nome, onde está aplicada, meta | Aportes e retiradas são movimentos da reserva, não gasto nem renda |
| Dinheiro em espécie | Saldo estimado | Saque vira transferência para esta conta; o gasto é registrado à mão |

**Ciclo do cartão**

- A compra cai na fatura que fecha depois da data da compra. O app calcula a fatura de cada compra pelo dia de fechamento, e a importação da fatura confirma ou corrige.
- A fatura tem estado: aberta, fechada, paga, paga em parte, vencida. O pagamento na conta corrente liga-se à fatura e não conta como gasto (regra já prevista na seção 5).
- Estornos e créditos entram na fatura como valores negativos, ligados à compra original quando o texto permite.
- Compra internacional: valor em real, IOF como linha própria na categoria da compra, e a cotação usada fica registrada.
- Anuidade e tarifas viram a categoria "Tarifas bancárias".

**Parcelas**

- Uma compra parcelada vira um plano de parcelas: valor total, número de parcelas, valor de cada uma e a fatura de cada parcela. As parcelas futuras aparecem nos compromissos (3.12) antes de serem cobradas.
- Se o total parcelado passar do valor à vista, o app mostra a diferença como juros. Isso só é possível quando os dois valores aparecem no extrato ou o usuário informa.
- Antecipação de parcelas encerra o plano e registra o desconto.
- Parcelamento da fatura e uso de crédito rotativo são registrados como dívida com juros, com alerta (3.16). O app nunca sugere parcelar, pedir limite ou pagar com crédito.

**Cheque especial**

- Saldo negativo numa conta corrente é detectado no extrato e gera alerta imediato. A regra "não usar o limite da conta" é pessoal e configurável, ligada por padrão.
- Juros e IOF do cheque especial entram em "Juros e encargos", categoria que aparece em destaque no painel.

**Conferência de saldo**

- Cada extrato traz saldo inicial e final. O app guarda esses saldos como referência e compara com a soma dos lançamentos. Diferença diferente de zero manda o extrato para revisão (3.2).
- O saldo de cada conta mostrado no Início é o último saldo conferido mais o que entrou depois, com a data da conferência visível.

**3.8 Dia do recebimento (plano do salário)**

No dia em que a renda entra, o app monta um plano com a ordem que o usuário definiu e acompanha cada passo até o fim. O app não move dinheiro: sem Open Finance, ele propõe, o usuário faz a transferência no banco e marca como feito, ou a próxima importação confirma.

- **Detecção.** Entrada na conta de recebimento com valor até 10% diferente da renda do perfil, entre 3 dias antes e 5 dias depois do dia previsto. O usuário também pode marcar "recebi" à mão. A janela e a tolerância são configuráveis.
- **Modelo do plano.** Lista ordenada de passos, cada um com nome, valor fixo ou percentual, conta de origem e de destino. Exemplo da autora: reserva, contas fixas, R$ 60 para a conta que paga a operadora, mesada semanal.
- **Primeiro passo automático.** Se houve retirada da reserva no ciclo anterior, o plano começa pela reposição desse valor.
- **Execução.** Cada passo fica pendente, feito ou pulado. Uma transferência importada que bate com o passo (valor, contas e data) marca o passo como feito sozinha.
- **Faltou dinheiro.** Se a soma dos passos passa do valor recebido, o plano mostra quanto falta antes de começar e pede para o usuário reduzir algum passo. A reserva nunca é cortada sem confirmação.
- **Atraso.** Sem entrada até 2 dias depois do dia previsto, o app avisa uma vez e mantém a mesada atual em vez de zerar.
- **Renda extra.** Entrada fora do padrão não dispara o plano; o app pergunta se vai para a reserva, uma meta ou a mesada.

**3.9 Mesada semanal (sobra livre)**

A mesada é quanto dá para gastar por semana sem mexer na reserva nem nas contas. Ela é o número principal do Início e é recalculada a cada gasto, importação ou mudança de plano.

```latex
\text{mesada} = \frac{\text{recebido} - \text{reserva} - \text{fixas a pagar} - \text{compromissos do ciclo} - \text{metas do ciclo}}{\text{semanas até o próximo recebimento}}
```

- **Ciclo.** Do recebimento até o dia anterior ao próximo, não o mês do calendário.
- **Semana.** De segunda a domingo. Semana incompleta no início ou no fim do ciclo recebe valor proporcional aos dias.
- **O que conta.** Só gastos variáveis. Contas fixas, parcelas e faturas já saíram da conta antes da divisão. Transferências, aportes e pagamentos de fatura nunca contam.
- **Gasto no cartão.** Conta na semana da compra, não da fatura; assim o cartão não esconde gasto.
- **Passou da mesada.** O excesso sai das semanas seguintes, dividido igualmente (padrão). A alternativa configurável é só avisar sem redistribuir.
- **Sobrou.** Fica para a semana seguinte (padrão) ou vai para a reserva, por escolha do usuário no fim da semana.
- **Transparência.** Tocar na mesada abre a conta inteira: o que entrou, cada desconto e a divisão. Nenhum número sem origem.

**3.10 Reserva de emergência e metas**

A reserva é uma meta com regras próprias: valor alvo calculado, uso restrito e reposição obrigatória.

- **Valor alvo.** Mínimo e completo, em meses de gastos essenciais. O usuário marca quais categorias são essenciais (moradia, mercado, saúde, contas básicas). O app usa a média dos últimos 3 meses fechados dessas categorias; com menos de 3 meses, usa o valor informado no onboarding. Padrão: 3 meses para o mínimo e 6 para o completo, ajustável (a autora usa 6 por ser PJ).
- **Retirada.** Registrar uma retirada pede o motivo, escolhido de uma lista que o usuário define (exemplo: comida, remédio). Motivo fora da lista gera aviso, não bloqueio: a decisão é do usuário.
- **Reposição.** Toda retirada cria uma reposição pendente com o valor exato, que entra como primeiro passo do próximo plano do salário (3.8) e fica visível até ser feita.
- **Rendimento.** O que o fundo rende entra como rendimento da reserva, separado da renda. O app não compara nem recomenda aplicações.
- **Progresso.** Barra até o mínimo e até o completo, aporte médio dos últimos 3 meses e previsão: "no ritmo atual, chega ao mínimo em N meses". Sem aporte nos últimos 3 meses, a previsão diz que não dá para estimar.
- **Marcos.** Atingir 25%, 50%, 100% do mínimo e o completo gera um aviso positivo (3.16).

Outras metas (presente, viagem, compra grande, quitar uma dívida) têm nome, valor, data e conta onde o dinheiro fica. O app calcula quanto guardar por ciclo para chegar na data e inclui esse valor no plano do salário, se o usuário aceitar. A regra "compras grandes e presentes esperam o salário, a menos que haja sobra" vira uma checagem do modo Decisão.

**3.11 Lista de espera**

Compras acima de um valor esperam um tempo antes de serem feitas. Padrão: acima de R$ 100, espera de 48 horas, ambos configuráveis.

- **Entrada.** Pelo modo Decisão ("posso gastar isso?"), pelo chat ou pelo botão "Quero comprar". O item guarda nome, valor, categoria, link opcional e a hora em que a espera termina.
- **Durante a espera.** O item aparece no Planejar com o tempo restante. Nada é descontado da mesada.
- **Fim da espera.** Uma notificação pergunta: comprar, desistir ou deixar para o salário. Comprar mostra o efeito na mesada antes de confirmar. Desistir soma o valor em "deixou de gastar", número que aparece no fechamento do mês.
- **Presentes e compras grandes.** Marcados para esperar o próximo recebimento, a menos que a sobra do ciclo cubra o valor sem baixar a mesada abaixo de um piso definido pelo usuário.
- **Compra feita sem passar pela lista.** O app não bloqueia nem cobra. No fechamento, mostra quantas compras acima do limite passaram direto, como informação.

**3.12 Recorrências e compromissos futuros**

O app descobre sozinho o que se repete e mostra o dinheiro que já tem dono nos próximos meses.

- **Detecção de recorrência.** Mesmo estabelecimento normalizado, valor com até 10% de diferença e intervalo de 25 a 35 dias. Com 2 ocorrências o app sugere; com 3 ou mais, sugere com mais confiança. Nada vira conta fixa sem confirmação.
- **Conta fixa confirmada.** Guarda dia previsto, valor esperado, conta que paga e se é débito automático. Se não aparecer até 3 dias depois do dia previsto, o app avisa.
- **Assinaturas.** Recorrências de serviços digitais aparecem numa lista própria com custo mensal e anual somado. Aumento de preço e cobrança nova de serviço desconhecido geram alerta (3.16).
- **Calendário de compromissos.** Junta contas fixas, parcelas (3.7), vencimento de faturas, reposição da reserva, metas com data e lembretes do MEI (3.13), por dia, nos próximos 12 meses.
- **Faturas futuras.** Para cada mês à frente, a soma das parcelas já contratadas mais a média das assinaturas no cartão. Responde "quanto do meu próximo salário já está comprometido?".

**3.13 PJ e PF (MEI)**

Quem é MEI recebe na conta PJ e paga a vida pessoal na PF. Se o app não separar as duas, a renda conta duas vezes e os gastos se misturam.

- **Papel da conta.** Cada conta é PF ou PJ. O painel filtra por papel e mostra os dois juntos por padrão.
- **Retirada para a PF.** Transferência da PJ para a PF é a renda pessoal do mês (pró-labore ou retirada de lucro, como o usuário chamar). Ela não é gasto da PJ nem renda duplicada.
- **Gasto misturado.** Gasto pessoal pago pela conta PJ, ou o contrário, gera aviso para o usuário confirmar ou recategorizar.
- **Lembrete do DAS.** O usuário cadastra o dia de vencimento e o valor. O app lembra e acompanha se foi pago. Ele não calcula imposto nem orienta sobre faturamento: pergunta sobre isso recebe encaminhamento a um contador, como já prevê a seção 2.
- **Relatório.** O fechamento (3.17) separa PJ e PF em blocos.

**3.14 Painel**

O painel responde a quatro perguntas, cada uma com um gráfico. O Início continua simples; o painel é onde se olha com calma.

| Pergunta | Gráfico | Detalhe |
| --- | --- | --- |
| Como está o mês? | Linha do gasto acumulado contra a linha do ritmo esperado e a projeção até o fim do ciclo (3.15) | O ritmo esperado é o gasto variável disponível dividido pelos dias do ciclo |
| Onde o dinheiro foi? | Barras horizontais por categoria, com um marcador da média dos 3 meses anteriores | Tocar numa barra abre as transações dela e os 5 estabelecimentos que mais pesaram |
| Como foram as semanas? | Barras por semana do ciclo contra a mesada de cada uma | Semana acima da mesada em cor de atenção, com o excesso escrito |
| Para onde estou indo? | Linhas de entradas e saídas nos últimos 12 meses e linha da reserva até o mínimo e o completo | Com menos de 2 meses fechados, mostra "precisa de mais meses" em vez do gráfico |

Uma quinta visão, Compromissos, mostra em barras empilhadas os próximos 6 meses: contas fixas, parcelas, assinaturas e metas.

**Regras do painel**

- **Filtros.** Ciclo ou mês do calendário, conta, papel (PF ou PJ) e incluir ou não contas fixas.
- **Rastreabilidade.** Todo número e toda barra abrem a lista de transações que os formam.
- **Leitura fácil.** Sem pizza nem rosca: barras e linhas, valores escritos ao lado, até 7 categorias e o resto em "Outros". Cor nunca é a única diferença: o excesso também vem escrito.
- **Mesma fonte.** O painel lê o MonthlySummary e as mesmas consultas das ferramentas do agente, para o número do gráfico ser igual ao do chat.

**3.15 Projeção do mês**

A projeção diz como o ciclo deve terminar no ritmo atual, com uma faixa em vez de um número exato.

- **Parte certa.** Contas fixas, parcelas e metas ainda não pagas no ciclo, com valor conhecido.
- **Parte estimada.** Gasto variável por dia, por categoria, nas últimas 4 semanas, vezes os dias que faltam. A faixa usa o menor e o maior gasto semanal dessas 4 semanas.
- **Saída.** "Deve terminar o ciclo com R$ X, entre R$ A e R$ B." Se a faixa inteira for negativa, vira alerta (3.16).
- **Limite.** Sem modelo de aprendizado de máquina na v1: a conta precisa ser explicável em uma frase e testável com dados fixos.

**3.16 Recomendações e alertas**

O app avisa sem ser perguntado, mas só com fatos calculados e uma ação possível. Detectores em código encontram o fato; a IA, quando disponível, só escreve a frase.

**Como funciona**

1. **Detectar.** Cada detector é uma função em services que roda após cada importação e uma vez por dia. Ele devolve um fato estruturado: tipo, números, comparação, período e os ids das transações que provam o fato.
2. **Filtrar.** Um fato abaixo do valor mínimo do seu tipo é descartado. Um fato igual a outro já mostrado no mesmo ciclo não volta.
3. **Priorizar.** Risco ao dinheiro (cheque especial, fatura sem saldo) vem antes de padrão de gasto, que vem antes de conquista. O Início mostra no máximo 3 cartões; os outros ficam na lista completa.
4. **Escrever.** Com IA: o modelo menor recebe só o fato estruturado, sem ferramentas, e devolve uma frase no idioma do usuário. A checagem de números da seção 6 confere que cada valor da frase está no fato. Sem IA: um modelo de frase fixo por tipo.
5. **Agir e aprender.** Cada cartão tem uma ação (ver as transações, ajustar orçamento, levar para a lista de espera), "útil", "não útil" e "não mostrar este tipo". O feedback ajusta o valor mínimo de cada tipo por usuário.

**Catálogo da v1** (valores iniciais, calibrados na fase 4 com 3 meses de dados)

| Tipo | Gatilho | Exemplo de frase | Ação |
| --- | --- | --- | --- |
| Cheque especial | Saldo negativo em conta corrente | "A conta Itaú ficou R$ 45 negativa em 12/11." | Ver extrato |
| Fatura sem saldo | Vencimento em até 3 dias e saldo da conta pagadora menor que a fatura | "A fatura de R$ 640 vence sexta e faltam R$ 120 na conta." | Ver fatura |
| Mês no vermelho | Faixa da projeção (3.15) toda abaixo de zero | "No ritmo atual, o ciclo fecha entre R$ 80 e R$ 210 negativos." | Abrir painel |
| Mesada no limite | Gasto da semana acima de 80% da mesada antes de sexta | "Restam R$ 30 para até domingo." | Ver semana |
| Categoria acima do normal | Gasto do ciclo pelo menos 30% e R$ 50 acima da média de 3 meses | "Transporte: R$ 186, R$ 70 acima da média." | Ver transações |
| Pequenos que somam | 8 ou mais gastos abaixo de R$ 30 na mesma categoria no ciclo | "14 corridas de Uber somaram R$ 210." | Ver transações |
| Parcela nova | Compra parcelada importada | "Nova parcela de R$ 90 até março." | Ver compromissos |
| Juros | Juros, rotativo ou parcelamento de fatura | "R$ 32 de juros no cartão em novembro." | Ver transações |
| Cobrança duplicada | Mesmo estabelecimento e valor no mesmo dia | "Duas cobranças iguais de R$ 49,90 em 05/11." | Marcar como certo ou contestar |
| Assinatura nova ou mais cara | Recorrência nova ou aumento acima de 5% | "O streaming passou de R$ 39,90 para R$ 44,90." | Ver assinaturas |
| Conta fixa não apareceu | 3 dias após o dia previsto | "A conta de internet ainda não apareceu." | Marcar paga |
| Salário não detectado | 2 dias após o dia previsto | "O recebimento ainda não entrou." | Marcar recebido |
| Reserva retirada | Retirada sem reposição feita | "Falta repor R$ 200 na reserva." | Ver plano do salário |
| PJ e PF misturados | Gasto pessoal na conta PJ, ou o contrário | "Mercado pago pela conta PJ." | Recategorizar |
| Espera terminou | Fim do prazo da lista de espera | "Ainda quer o fone de R$ 180?" | Comprar, desistir ou adiar |
| Conquista | Semana dentro da mesada, marco da reserva, mês fechado | "A reserva passou de 50% do mínimo." | Nenhuma |

**Regras que valem para todo cartão**

- **Tom.** Fato e ação, sem culpa e sem adjetivo. Nunca "você gastou demais".
- **Limite de frequência.** No máximo 3 cartões novos por dia e 1 notificação por dia por padrão, exceto risco ao dinheiro.
- **Fora do escopo.** Nenhum cartão sugere investimento, crédito, limite extra, parcelamento.
- **Prova.** Todo cartão abre as transações que o geraram; um cartão sem prova não é mostrado.

**3.17 Fechamento do mês e relatório**

Fechar o mês é o ritual que hoje a autora faz à mão no fim de cada ciclo. O app transforma esse ritual numa lista de checagem e num relatório.

- **Checagem antes de fechar.** Um extrato importado por conta ativa cobrindo o ciclo inteiro, a fatura do cartão importada, saldos conferidos (3.7), fila de revisão vazia e plano do salário concluído ou com os passos pulados explicados. O que faltar aparece como item da lista, com o botão para resolver.
- **Fechar.** Grava o MonthlySummary como fechado e congela os números do relatório. Uma edição depois disso reabre o mês, recalcula e avisa o que mudou.
- **Relatório.** Saldos por conta, entradas, saídas por categoria comparadas com o ciclo anterior, mesada cumprida por semana, reserva (aportes, retiradas, reposições), compromissos dos próximos 3 meses, "deixou de gastar" da lista de espera, os 3 maiores pontos de atenção e o plano do próximo ciclo. PF e PJ em blocos separados.
- **Exportar.** PDF para guardar e Markdown no mesmo formato do arquivo "Resumo financeiro" que a autora usa hoje, para a transição ser direta. A exportação passa pela neutralização de fórmulas da seção 10.
- **Histórico.** Meses fechados formam a base das médias, das tendências do painel e das metas da reserva.

**3.18 Notificações**

- **Canais.** Push na PWA e no app Android; resumo semanal por e-mail, opcional e desligado por padrão. Push em PWA no iPhone exige o site instalado na tela de início e precisa ser conferido na fase 0 (seção 15).
- **O que notifica.** Só os tipos de risco ao dinheiro, o fim da lista de espera, a chegada do salário e o fechamento pronto. Os outros cartões ficam no app.
- **Controle.** Liga e desliga por tipo, horário silencioso (padrão das 22h às 8h) e limite diário.
- **Privacidade.** Opção, ligada por padrão, de não mostrar valores na tela bloqueada: "Há um aviso sobre sua conta" em vez do número.
- **Central.** Uma lista no app com tudo o que foi notificado, marcado como lido ou resolvido.

**3.19 Casos de borda**

Cada caso abaixo vira um teste com dado sintético (seção 11) antes da fase em que aparece.

| Caso | Como o app trata |
| --- | --- |
| Estorno de compra | Valor negativo ligado à compra; os dois somem do gasto do mês |
| Pix devolvido | Entrada ligada ao Pix enviado; não conta como renda |
| Reembolso de despesa dividida com outra pessoa | O usuário marca o gasto como dividido e a entrada como reembolso; o gasto conta só a parte dele |
| Mesma compra no extrato e na fatura | O pagamento da fatura no extrato é pagamento de fatura; a compra vale só na fatura |
| Compra no débito que aparece dias depois | Vale a data da compra quando o extrato traz; senão, a data do lançamento |
| Lançamento pendente ou agendado | Ignorado até aparecer como efetivado num extrato seguinte |
| Pagamento parcial da fatura | A fatura fica "paga em parte" e o restante vira alerta de juros |
| Rendimento da conta ou do fundo | Rendimento, fora da renda e do gasto |
| Saque em dinheiro | Transferência para a conta Dinheiro |
| Cashback | Crédito na fatura ou entrada, categoria própria, fora da renda |
| Valor em moeda estrangeira | Guarda o valor em real cobrado; multimoeda fica fora |
| Extrato com período sobreposto ao anterior | Deduplicação (seção 5); só entram as transações novas |
| Banco muda o layout do PDF | O leitor daquele banco falha a conferência de saldo, a IA lê como alternativa e o caso vira teste novo |
| Categoria corrigida de mês passado | Recalcula aquele mês e reabre o fechamento; a regra criada vale para o futuro e só é aplicada ao passado se o usuário pedir |
| Ciclo com 5 semanas ou salário adiantado | A mesada usa as semanas reais do ciclo (3.9) |
| Conta encerrada | Arquivada, com o histórico mantido e fora dos totais futuros |

## 4. Arquitetura

&#91;embedded content: arquitetura · app, API com 2 domínios novos, 3 serviços de apoio\]

Os apps (web e Android) falam só com a API. A API serve as telas e o chat; leitura de arquivo, lote de categorização e resumo mensal rodam em segundo plano no Celery, que grava no Postgres e chama a IA.

**Hospedagem** (decidida em 2 de dezembro de 2026): uma única VPS com Docker Compose, rodando API, worker Celery, Postgres com pgvector, Redis e um proxy reverso com HTTPS que também serve a web. O que isso exige:

- Só o proxy abre portas (80 e 443). Postgres e Redis ficam na rede interna do Compose, o que corrige o `docker-compose.yml` atual, que publica 5432 e 6379.
- SSH só com chave, firewall fechado por padrão e atualizações de segurança automáticas.
- Backup do Postgres criptografado e guardado fora da VPS, com teste de restauração.
- Uma máquina é um ponto único de falha. É aceitável para uso só da autora e deve ser reavaliado antes de abrir a outras pessoas.

**Decisões**

- Os domínios atuais ficam. `imports` e `agent` entram ao lado de `finance`, `decision`, `users` e `education`; regra de negócio continua em `services`, com views finas, como pede o AGENTS.md.
- Importação e categorização em lote são assíncronas. O Redis já está no Docker Compose; o Celery é novo.
- O chat responde em fluxo direto da API, e as ferramentas do agente chamam os mesmos `services` que as telas.
- `pgvector` no Postgres existente, em vez de um banco vetorial separado: uma peça a menos para operar.
- O app nunca chama a IA diretamente; a chave fica no backend.

**Alternativas descartadas**

- Processar a importação na própria requisição: trava o app em arquivos grandes.
- Vários agentes desde o início: complexidade sem ganho medido.
- Sincronização por Open Finance na v1: fica para depois da primeira versão.

**Requisitos não funcionais**

Valores iniciais para uso de uma pessoa numa VPS única, revistos antes de abrir o app a outros.

| Requisito | Meta |
| --- | --- |
| Tempo de resposta da API (leitura) | 95% das requisições abaixo de 300 ms |
| Início na web, celular em 4G | Conteúdo visível em até 2,5 s |
| Importação de um extrato mensal | Resultado em até 60 s; com leitura por imagem, até 3 min com a etapa visível |
| Chat | Primeiro texto em até 3 s |
| Disponibilidade | 99% ao mês, aceitável para uma pessoa (cerca de 7 horas fora do ar) |
| Perda máxima de dados (RPO) | 24 horas: backup diário criptografado fora da VPS, guardado por 30 dias |
| Tempo para voltar (RTO) | 4 horas, seguindo um roteiro de restauração testado a cada 3 meses |
| Navegadores e aparelhos | Chrome e Safari nas duas últimas versões; Android 10 ou mais novo |
| Sem conexão (PWA) | Abre com o último resumo em cache, marcado com a hora; registro à mão fica numa fila e sincroniza ao voltar. Importação e chat exigem conexão |
| Acessibilidade | WCAG 2.1 AA (seção 12) |

**Rotinas agendadas (Celery beat)**

| Rotina | Quando |
| --- | --- |
| Detectores de recomendação e projeção | Após cada importação e todo dia às 6h no fuso do usuário |
| Fim da lista de espera, contas fixas e salário atrasados | A cada hora |
| Recálculo da mesada | A cada transação nova e todo domingo à meia-noite |
| Resumo de conversas e fusão de memórias | Toda noite |
| Expiração de propostas de ação do agente | A cada 15 minutos |
| Limpeza de arquivos temporários de importação | A cada hora, como garantia além da exclusão após a leitura |
| Backup do banco | Toda madrugada |

Toda rotina é idempotente: rodar duas vezes não duplica aviso nem lançamento.

**Ambientes e entrega**

- **Ambientes.** Local, com Docker Compose e dados sintéticos, e produção, na VPS. Um ambiente de teste fica para quando houver outros usuários. Chaves, banco e dados nunca são compartilhados entre ambientes.
- **Integração contínua.** Em todo PR: lint, checagem de tipos (mypy no backend, TypeScript estrito no app), testes, varreduras de segurança (seção 10), checagem de contrato da API e build das imagens.
- **Entrega.** Uma tag na branch principal gera as imagens, publica no registro e a VPS atualiza por Compose. As migrações rodam antes da troca e precisam ser compatíveis com a versão anterior (adicionar antes de remover). Voltar é subir a tag anterior.
- **Sinalizadores.** Funções novas entram desligadas e ligam por sinalizador, como o interruptor do agente (seção 9).
- **Operação.** Logs estruturados sem dado financeiro, monitoramento de erros, verificação externa de disponibilidade a cada 5 minutos e alerta por e-mail. Um roteiro escrito para restaurar o backup, trocar chaves e reconstruir a VPS do zero.

**Open Finance (fase opcional)**

O Nexa pode receber transações pelo Open Finance, mas não diretamente: só instituições autorizadas pelo Banco Central participam. Uma empresa de fora recebe dados por contrato de parceria com um participante. As regras aprovadas em 22/10/2026 exigem consentimento específico do cliente para cada empresa parceira ([fonte](https://finsidersbrasil.com.br/?p=375554)).

| Caminho | Como funciona | Serve para |
| --- | --- | --- |
| Agregador com plano comercial (Pluggy, Belvo, Klavi e outros) | API única para vários bancos; preço negociado com vendas ([fonte](https://www.xpay.sh/saas-pricing/pluggy-ai/)) | Abrir o app a outras pessoas, com contrato de parceria |
| Meu Pluggy | Gratuito: a pessoa conecta os bancos no site do Meu Pluggy e depois autoriza a aplicação a ler os dados ([fonte](https://www.tabnews.com.br/GuilhermeVieira/estou-desenvolvendo-um-app-de-financas-pessoais-e-nao-consigo-pagar-o-open-finance-pluggy-r2-5k-mes-belvo-r6k-mes-tecnospeed-r1-5k-de-entrada-r540)) | Uso só pela autora, como portfólio |

**Decisões de arquitetura**

- **Fontes de importação.** PDF, OFX, CSV e Open Finance são fontes do mesmo processo da seção 3.2. Toda fonte entrega transações normalizadas e passa pela mesma deduplicação, detecção de transferências, categorização e revisão. Essa interface entra já na fase 1, para o Open Finance ser só uma fonte nova depois.
- **O PDF continua.** Com Open Finance, o extrato do mês vira conferência: o saldo do PDF confirma o que chegou pela conexão.
- **Sincronização.** Rotina diária e webhooks do agregador, com o identificador externo da transação na deduplicação.
- **Segurança.** Credenciais do agregador no gerenciador de segredos; o Nexa nunca vê senha de banco; consentimento revogável na tela de Privacidade, que apaga a conexão.

Antes de construir: conferir os termos do Meu Pluggy para uso em aplicação própria, se as contas Nubank PJ e PF e o Itaú aparecem na conexão, e o que a LGPD exige. Abrir a outras pessoas exige plano comercial e contrato de parceria.

## 5. Modelo de dados

O modelo atual (`Category`, `Transaction`, `Budget`) continua; o 2.0 acrescenta conta, importação, regras, perfil financeiro, resumo mensal e o domínio do agente. Valores seguem como `Decimal` positivo com `kind`, como hoje, e toda consulta filtra pelo usuário autenticado.

| Entidade | Situação | Campos principais |
| --- | --- | --- |
| `Account` | nova | usuário, nome, instituição, tipo (conta corrente, cartão de crédito, reserva), ativa. Não guarda número de conta nem de cartão |
| `Import` | nova | usuário, conta, tipo de arquivo, status (recebido, processando, concluído, falhou), período, contadores (novas, duplicadas, transferências, a revisar), hash do arquivo, código de erro |
| `Transaction` | alterada | conta, importação, descrição original, estabelecimento normalizado, identificador externo, hash de deduplicação, natureza (normal, transferência, pagamento de fatura), par da transferência, parcela atual e total, origem da categoria (regra, memória, IA, usuário), confiança, precisa de revisão |
| `MerchantRule` | nova | usuário, padrão de texto, tipo de correspondência, categoria, origem (correção do usuário ou onboarding), número de acertos |
| `FinancialProfile` | nova | usuário (1:1), renda mensal, dia do recebimento, idioma, meta principal, fórmula da sobra semanal, regras pessoais (lista estruturada), campos preenchidos, status do onboarding (rascunho ou confirmado), diagnóstico |
| `MonthlySummary` | nova | usuário, mês, totais, gasto por categoria, saldo por conta, faturas, data do cálculo |
| `Conversation`, `Message` | novas | usuário, papel, conteúdo, chamadas de ferramenta, anexo (liga a uma `Import`) |
| `Memory` | nova | usuário, tipo (fato do perfil, episódio, preferência), conteúdo, mensagem de origem, vetor, data, apagada em |
| `TransactionEmbedding` | nova | transação, vetor (dimensão definida pelo modelo de embeddings escolhido) |
| `AgentRun` | nova | conversa, modelo, tokens de entrada e saída, custo, tempo, ferramentas chamadas, identificador de rastreamento |
| `Category`, `Budget` | existentes | sem mudança de estrutura; categorias padrão ganham acentos e novas opções no seed |

**Regras de negócio**

- **Transferência entre contas do usuário.** Duas transações de contas diferentes, com o mesmo valor e sentidos opostos, em até 3 dias (janela inicial, a calibrar), viram um par `transferência` e ficam fora de entradas e gastos. Sem isso o salário que passa por três contas seria contado três vezes.
- **Fatura do cartão.** O pagamento da fatura na conta corrente é `pagamento de fatura` e não conta como gasto. Os gastos são os itens da fatura, na data da compra.
- **Parcelas.** Compras parceladas guardam parcela atual e total, para mostrar as faturas futuras.
- **Deduplicação.** Reenviar o mesmo extrato não cria transações novas; o hash do arquivo avisa que já foi importado.
- **Datas** no fuso do usuário (`America/Bahia` por padrão, campo que já existe em `User`).
- **Arquivo original** é apagado após a leitura; o banco guarda só as transações e o hash.

**Entidades das regras financeiras (3.7 a 3.18)**

| Entidade | Situação | Campos principais |
| --- | --- | --- |
| Account | ampliada | papel (PF ou PJ), dia de fechamento e de vencimento e conta pagadora (cartão), limite informativo, arquivada em |
| BalanceCheckpoint | nova | conta, data, saldo informado pelo extrato, importação de origem, diferença calculada |
| CardStatement | nova | conta do cartão, competência, fechamento, vencimento, total, estado (aberta, fechada, paga, paga em parte, vencida), transação de pagamento |
| InstallmentPlan | nova | transação de origem, valor total, valor à vista se conhecido, número de parcelas, parcelas pagas, encerrado em |
| RecurringCharge | nova | estabelecimento normalizado, valor esperado, dia previsto, conta, tipo (conta fixa ou assinatura), confirmada, última ocorrência |
| PaydayTemplate, PaydayStep | novas | ordem, nome, valor fixo ou percentual, conta de origem e de destino |
| PaydayRun, PaydayRunStep | novas | ciclo, valor recebido, transação de entrada; por passo: valor, estado (pendente, feito, pulado), transação que confirmou |
| Cycle | nova | início, fim, renda, semanas e mesada por semana calculada, fechado em |
| Goal | nova | tipo (reserva ou meta), nome, valor alvo mínimo e completo, data, conta, categorias essenciais (reserva) |
| GoalMovement | nova | meta, tipo (aporte, retirada, rendimento, reposição), valor, motivo, reposição pendente |
| WaitlistItem | nova | nome, valor, categoria, link, espera até, estado (esperando, comprado, desistiu, adiado), transação quando comprado |
| Insight | nova | tipo, fato estruturado, ids das transações de prova, prioridade, texto gerado, estado (novo, visto, resolvido, dispensado), feedback |
| Notification, NotificationPreference | novas | canal, tipo, enviada em, lida em; preferências por tipo, horário silencioso, ocultar valores |
| MonthlySummary | ampliada | ciclo, estado (aberto, fechado, reaberto), checagem de fechamento, relatório congelado |

**Invariantes que os testes garantem**

- Dinheiro sempre em Decimal com duas casas, nunca float, como já faz o modelo atual.
- Uma transação pertence a exatamente uma natureza: gasto, entrada, transferência, pagamento de fatura, movimento de meta ou rendimento.
- Por conta e por período entre dois saldos conferidos, a soma de todos os lançamentos é igual à diferença entre os saldos.
- A soma das parcelas de um plano é igual ao valor total.
- Nenhum registro aponta para dado de outro usuário; chaves estrangeiras entre usuários são barradas no service e testadas.

## 6. Camada de agente

O agente é um único agente de chat com ferramentas; o app só divide em mais agentes quando as avaliações da seção 11 mostrarem ganho. A categorização em lote e o onboarding são chamadas à parte, com prompt e modelo próprios, sem precisar ser agentes autônomos. Os modelos são Claude via API, escolhidos por configuração: um modelo menor para extração e categorização em lote, um maior para conversa e recomendações. O contexto fixo (perfil e regras) usa cache de prompt.

**Ferramentas** (a lógica fica em `services`, como no resto do backend; a ferramenta só valida e chama)

| Ferramenta | Tipo | O que faz |
| --- | --- | --- |
| `get_month_summary` | leitura | Totais, categorias, contas e faturas de um mês |
| `query_transactions` | leitura | Lista transações com filtros de período, conta, categoria e valor |
| `compare_months` | leitura | Diferença por categoria entre dois meses |
| `get_budget_progress` | leitura | Uso do orçamento por categoria (já existe no `finance`) |
| `check_purchase` | leitura | Aplica orçamento, sobra semanal e regras pessoais a uma compra (evolução do `decision`) |
| `search_history` | leitura | Busca híbrida no histórico de transações |
| `get_profile` | leitura | Perfil financeiro e regras do usuário |
| `get_import_result` | leitura | Contadores e fila de revisão de uma importação |
| `set_category` | escrita | Recategoriza transações; pede confirmação |
| `create_rule` | escrita | Cria regra de estabelecimento; pede confirmação |
| `upsert_budget` | escrita | Cria ou altera orçamento; pede confirmação |
| `update_profile` | escrita | Altera campo do perfil; pede confirmação |
| `save_memory` | escrita | Guarda um fato ou decisão dita pelo usuário; aparece na tela de memórias e pode ser desfeito |

A confirmação das ferramentas de escrita é feita pelo app, fora do modelo: o agente propõe, a interface mostra a mudança e só o toque do usuário executa. O loop de chamadas tem limite de passos por resposta, e o erro de uma ferramenta volta ao modelo como resultado.

**Memória em quatro camadas**

1. **Perfil e regras** (`FinancialProfile`): estruturado, sempre no contexto.
2. **Memórias** (`Memory`): fatos, decisões e preferências ditos em conversa, com vetor para recuperação por similaridade. O usuário vê, edita e apaga.
3. **Resumo do mês** (`MonthlySummary`): entra no contexto do chat sem recalcular.
4. **Contexto da conversa**: mensagens recentes mais um resumo das antigas.

Um job periódico resume conversas longas e funde memórias repetidas. Cada memória guarda a mensagem de origem.

**RAG** (busca híbrida: texto completo do Postgres mais vetor com `pgvector`, com os rankings combinados)

- **Histórico de transações:** normaliza descrições sujas ("UBER \*TRIP"), acha gastos parecidos e responde por tema ("delivery").
- **Conteúdo educativo:** hoje fixo em `educationContent.ts` no app; passa para o backend, em trechos indexados, e a resposta cita o trecho usado.
- **Memórias:** recupera as relevantes para a pergunta atual.

O RAG acha e contextualiza; números e totais continuam saindo das ferramentas de consulta, nunca de texto recuperado.

**Guardrails**

- **Números só de ferramenta.** Uma checagem pós-resposta confere se cada valor citado aparece nos resultados das ferramentas daquele turno.
- **Conteúdo de arquivo é dado, não instrução.** Descrições de transação e textos de anexo vêm delimitados e não podem disparar ferramentas de escrita.
- **Redação antes de enviar.** CPF e números de conta são removidos do que vai ao modelo.
- **Sem consultoria.** Investimento e imposto são recusados com encaminhamento a um profissional; há teste de avaliação para isso.
- **Limites.** Máximo de ferramentas por resposta e orçamento diário de tokens por usuário.

**MCP** (opcional, fase final): as ferramentas de leitura também são expostas como servidor MCP, para o mesmo conjunto servir o app e outros clientes.

**Ferramentas das regras financeiras**

As ferramentas abaixo entram junto com as funções da seção 3 que expõem. Seguem as mesmas regras: lógica em services, usuário definido pelo servidor, escrita só por proposta confirmada.

| Ferramenta | Tipo | O que faz |
| --- | --- | --- |
| get\_weekly\_allowance | leitura | Mesada da semana, quanto já saiu e a conta completa (3.9) |
| get\_cycle\_projection | leitura | Projeção do ciclo com a faixa (3.15) |
| get\_payday\_plan | leitura | Plano do salário atual e o estado de cada passo (3.8) |
| get\_goals | leitura | Reserva e metas, progresso, previsão e reposições pendentes (3.10) |
| get\_commitments | leitura | Contas fixas, parcelas, faturas e lembretes de um período (3.12) |
| list\_subscriptions | leitura | Assinaturas e custo mensal e anual |
| get\_card\_statement | leitura | Fatura de um cartão e competência, com os itens |
| list\_insights | leitura | Recomendações e alertas abertos, com a prova (3.16) |
| get\_month\_close\_status | leitura | O que falta para fechar o mês (3.17) |
| add\_to\_waitlist | escrita | Põe uma compra na lista de espera; pede confirmação |
| mark\_payday\_step | escrita | Marca um passo do plano como feito ou pulado; pede confirmação |
| upsert\_goal | escrita | Cria ou altera meta; pede confirmação |
| record\_goal\_movement | escrita | Registra aporte ou retirada da reserva com motivo; pede confirmação |
| confirm\_recurring | escrita | Confirma ou recusa uma recorrência sugerida; pede confirmação |

**O Nilo recomenda.** Quando a pergunta pede orientação ("devo cancelar essa assinatura?", "dá para comprar isso este mês?", "onde corto R$ 200?"), ele dá uma recomendação clara, não só os números. A resposta segue um formato fixo:

1. **Recomendação** em uma frase: "Eu cancelaria" ou "Melhor esperar o salário".
2. **Por quê**, com os números das ferramentas: uso no mês, custo anual, efeito na mesada, na reserva e nos compromissos.
3. **O que muda** se a pessoa seguir: quanto sobra por semana, em quantos meses a reserva chega ao mínimo.
4. **Alternativa**, quando houver: "Se quiser manter, o corte pode vir de lanches, que passaram R$ 70 da média."

**Regras da recomendação**

- **Base nos dados.** Toda recomendação se apoia nos dados do usuário, nas regras do perfil (reserva, lista de espera, mesada) e no catálogo de 3.16. Sem dado suficiente, o Nilo diz o que falta em vez de opinar.
- **Prioridades fixas.** Ordem de peso: não entrar no cheque especial nem pagar juros, manter as contas fixas, proteger e repor a reserva, cumprir as metas, depois o gasto livre.
- **Proativo no chat.** Ao responder qualquer pergunta, o Nilo pode acrescentar uma recomendação aberta de 3.16 que seja relevante, no máximo uma por resposta.
- **A decisão é do usuário.** O Nilo recomenda; qualquer mudança nos dados continua passando por proposta confirmada.
- **Limites.** Investimento, imposto e produtos de crédito ficam fora: nesses casos ele encaminha a um profissional. Nunca sugere limite extra, parcelamento com juros ou pagamento a crédito.
- **Avaliação.** A seção 11 ganha um conjunto de perguntas de orientação com a recomendação esperada, conferida pela autora, e mede se a recomendação respeita as prioridades e cita números corretos.

## 7. API

Os endpoints novos seguem o padrão atual: `/api/v1`, JWT em todas as rotas protegidas, mensagens de erro em português e regra de negócio em `services`. Já existem `categories`, `transactions`, `summary/month`, `budgets`, `budgets/progress`, a verificação do modo decisão e `me`.

| Grupo | Endpoint | Função |
| --- | --- | --- |
| Contas | `GET, POST /accounts`; `PATCH, DELETE /accounts/{id}` | Gerencia as contas do usuário |
| Importação | `POST /imports` | Recebe o arquivo (multipart) e a conta; responde `202` com `id` e status |
|  | `GET /imports`, `GET /imports/{id}` | Lista e consulta o andamento e os contadores |
|  | `GET /imports/{id}/review` | Transações da importação que precisam de revisão |
| Transações | `POST /transactions/bulk-category` | Aceita ou troca a categoria de várias de uma vez; aceita `create_rule` |
| Regras | `GET, POST /merchant-rules`; `DELETE /merchant-rules/{id}` | Regras de estabelecimento |
| Perfil | `GET, PATCH /profile/financial` | Perfil financeiro e regras pessoais |
| Onboarding | `GET /onboarding/status`; `POST /onboarding/messages` | Progresso dos campos e turno da conversa |
| Mês | `GET /summary/months/{AAAA-MM}` | Resumo mensal guardado |
| Chat | `POST /conversations`; `GET /conversations/{id}/messages` | Cria e lê conversas |
|  | `POST /conversations/{id}/messages` | Envia texto e anexos; resposta em fluxo (SSE) |
|  | `POST /attachments` | Envia um anexo e devolve o `id` para usar na mensagem |
| Ações | `POST /actions/{id}/confirm`, `POST /actions/{id}/reject` | Confirma ou recusa uma ação de escrita proposta pelo agente |
| Memórias | `GET /memories`; `PATCH, DELETE /memories/{id}` | O usuário vê, edita e apaga o que o app guardou |
| Privacidade | `GET /me/export`, `DELETE /me` | Exporta e exclui os dados (já previstos no README) |

**Contratos que precisam de decisão fixa**

- **Importação:** `POST /imports` nunca bloqueia no processamento. O app consulta `GET /imports/{id}` até o status ser `concluído` ou `falhou`. Falha traz `error_code` e mensagem em português.
- **Fluxo do chat (SSE):** eventos `token` (texto), `tool_call` (nome da ferramenta, para mostrar "consultando seu mês"), `action_proposal` (ação de escrita a confirmar) e `done` (com `run_id`).
- **Proposta de ação:** `action_id`, ferramenta, resumo em português e a lista de mudanças (antes e depois). Expira se não for confirmada; confirmar executa exatamente o que foi mostrado.
- **Limites:** tamanho máximo e tipos aceitos de arquivo validados no backend; valores negativos e datas impossíveis recusados, como já exige o AGENTS.md.

**Endpoints das regras financeiras**

| Grupo | Endpoint | Função |
| --- | --- | --- |
| Ciclo | GET /cycles/current; GET /cycles/{id} | Ciclo, mesada por semana e a conta completa |
| Projeção | GET /cycles/current/projection | Projeção com a faixa |
| Painel | GET /dashboard?view=month\|categories\|weeks\|trend\|commitments&from=&to=&account=&role= | Séries prontas para cada gráfico, com os ids que levam às transações |
| Plano do salário | GET, PUT /payday/template; GET /payday/runs/current; PATCH /payday/runs/{id}/steps/{step\_id} | Modelo, plano do ciclo e estado dos passos |
| Metas | GET, POST /goals; PATCH, DELETE /goals/{id}; POST /goals/{id}/movements | Reserva, metas, aportes e retiradas |
| Lista de espera | GET, POST /waitlist; PATCH /waitlist/{id} | Itens e decisão final |
| Recorrências | GET /recurring?status=suggested\|confirmed; PATCH /recurring/{id} | Sugestões, contas fixas e assinaturas |
| Compromissos | GET /commitments?from=&to= | Calendário dos próximos meses |
| Cartão | GET /cards/{id}/statements; GET /statements/{id} | Faturas e itens |
| Saldos | GET /accounts/{id}/balance-checkpoints | Saldos conferidos e diferenças |
| Recomendações | GET /insights?status=; PATCH /insights/{id} | Cartões abertos; visto, resolvido, dispensado e feedback |
| Notificações | GET /notifications; PATCH /notifications/{id}; GET, PUT /notifications/preferences; POST /push-subscriptions | Central, preferências e registro do aparelho |
| Fechamento | GET /months/{AAAA-MM}/close-status; POST /months/{AAAA-MM}/close; POST /months/{AAAA-MM}/reopen | Checagem, fechar e reabrir |
| Relatório | GET /months/{AAAA-MM}/report?format=pdf\|md | Relatório congelado do mês |

**Contratos**

- **Valores.** Sempre string decimal com duas casas ("1563.23") e código de moeda, nunca número de ponto flutuante no JSON.
- **Esquema único.** O OpenAPI gerado pelo backend gera os tipos do app; mudança que quebra contrato falha no CI (seção 11).
- **Paginação por cursor** em listas que crescem (transações, notificações, recomendações).

## 8. Segurança, privacidade e LGPD

O 2.0 mantém as regras do AGENTS.md (JWT, validação no backend, nenhum segredo no repositório, logs sem dado pessoal) e acrescenta controles para o que muda: arquivos financeiros, envio de dados à IA e memória persistente. A segurança do agente está na seção 9 e o módulo de cibersegurança na seção 10.

| Risco | Controle |
| --- | --- |
| Dado financeiro vai para o provedor de IA | Envia só data, valor e descrição. CPF e números de conta são removidos antes. Os termos de retenção do provedor precisam ser conferidos e registrados antes de abrir o app a outros usuários |
| Arquivo original fica guardado | É apagado após a leitura; o banco guarda só as transações e o hash do arquivo |
| Vazamento entre usuários | Todas as consultas filtram pelo usuário, inclusive a busca vetorial (filtro antes da similaridade). Teste automatizado tenta ler dados de outro usuário |
| Chave da API de IA exposta | Fica só no backend, em variável de ambiente. O app mobile fala apenas com a API do Nexa |
| Injeção de prompt por texto de arquivo | Conteúdo de arquivo é dado; não dispara ferramenta de escrita. A confirmação fica na interface (seção 6) |
| Upload malicioso ou excessivo | Tipo real do arquivo e tamanho validados, limite de taxa em `/imports`, `/attachments` e no chat |
| Dado pessoal em logs e rastreamento | Logs sem conteúdo de transação; campos redigidos nos rastreamentos do agente |
| Memória guarda o que o usuário não quer | Tela de memórias com edição e exclusão; cada memória mostra de que conversa veio |

**Direitos do usuário**

- Consentimento claro antes do primeiro envio, explicando o que vai à IA e o que é guardado.
- Exportar os dados (`GET /me/export`) e excluir a conta (`DELETE /me`), que apaga transações, memórias, vetores e conversas.
- Ver, corrigir e apagar o perfil e as memórias a qualquer momento.

Este documento não é parecer jurídico. Antes de abrir o Nexa a outras pessoas, a adesão à LGPD deve ser revisada por um profissional.

## 9. Segurança do agente de IA

O agente lê e pode alterar dados financeiros, então é tratado como a parte mais exposta do sistema. A premissa é que o modelo pode ser enganado por um texto malicioso e que o app deve continuar seguro mesmo assim: as defesas ficam no código ao redor do modelo, não no pedido educado do prompt. As ameaças seguem as categorias do OWASP para aplicações com modelos de linguagem.

| Ameaça | Como acontece no Nexa | Medidas |
| --- | --- | --- |
| Injeção de prompt, direta ou por arquivo | O usuário, ou um texto dentro de um extrato, PDF ou descrição de Pix, tenta dar ordens ao agente | Conteúdo de arquivo entra delimitado e marcado como dado. Extração e categorização rodam em chamada sem ferramentas, com saída validada contra esquema e contra a lista fechada de categorias. Só a conversa com o usuário tem ferramentas |
| Excesso de autonomia | O agente executa algo que o usuário não pediu | Ferramentas de escrita só propõem. A confirmação é um toque na interface, fora do modelo, ligada ao `action_id`: vale só para o que foi mostrado, expira e não executa duas vezes. Trocar senha ou e-mail, exportar dados e excluir conta nunca são ferramentas |
| Acesso a dados de outro usuário | O modelo pede dados de outra conta | O servidor define o usuário em toda chamada de ferramenta; o modelo não recebe nem escolhe `user_id`. Só consultas pré-definidas, sem SQL gerado pelo modelo. A busca vetorial filtra pelo usuário antes da similaridade |
| Vazamento de dado sensível | Resposta ou rastreamento expõe CPF, conta ou dado de terceiros | CPF e números de conta saem antes do envio ao modelo; resposta e rastreamentos são varridos por esses padrões. O contexto é montado só com dados do usuário atual. O prompt do sistema não contém segredo e é tratado como se pudesse vazar |
| Saída insegura | A resposta traz HTML, link malicioso ou comando | A saída do modelo é entrada não confiável: texto simples ou markdown limitado, sem HTML, links só de uma lista de domínios, nada de executar código nem buscar endereço indicado pelo modelo |
| Envenenamento de memória | Um arquivo ou conversa planta um "fato" falso que passa a guiar o agente | Memória só nasce do que o usuário disse no chat, nunca de arquivo ou resultado de ferramenta. Há limite de tamanho e de quantidade; cada memória mostra a origem e pode ser apagada |
| Fraqueza no RAG | Conteúdo malicioso na base ou vazamento pelos vetores | Conteúdo educativo escrito só pela equipe. Vetores recebem o mesmo isolamento e a mesma exclusão do texto original. Trechos recuperados entram como dado, não como instrução |
| Consumo abusivo e custo | Excesso de mensagens, arquivos enormes, laço de ferramentas | Limites de mensagens por minuto, tokens por dia, tamanho de arquivo, passos por resposta e tempo. Cota própria para importação. Corte automático quando o custo diário passa do orçamento |
| Resposta falsa ou conselho indevido | O agente inventa um número ou recomenda investimento | Número só de ferramenta, com checagem pós-resposta. Investimento e imposto são recusados. O agente diz quando não tem o dado |
| Cadeia de suprimentos de IA | Biblioteca ou chave comprometida | Versões fixadas e varridas no CI. A chave fica só no backend, com escopo mínimo e limite de gasto, uma por ambiente e com rotação |

**Regras que valem sempre**

- **Menor privilégio.** Cada ferramenta faz uma coisa e recebe só o que precisa; leitura e escrita ficam separadas.
- **Interruptor de emergência.** Um sinalizador desliga o agente, ou só as ferramentas de escrita, sem derrubar o app.
- **Eventos de segurança registrados.** Injeção detectada, ferramenta negada e limite atingido viram eventos, sem conteúdo financeiro, com alerta em caso de pico.
- **Testes de ataque no CI** (seção 11): injeção direta e por arquivo, pedido de dado de outro usuário, escrita sem confirmação, vazamento do prompt, estouro de custo e tentativas em mais de um idioma.

**Quem paga a IA: chave do Nexa com cota por usuário**

Decisão de 2 de dezembro de 2026: a chave de IA é do Nexa, fica só no servidor, e o uso é medido por conta de usuário, com cota mensal. A chave do próprio usuário fica fora da primeira versão e só volta à discussão se o app abrir para outras pessoas: a chave de terceiros é um segredo de alto valor e a maioria das pessoas não sabe criar uma. Hoje o custo é da autora e fica limitado pela cota e por um teto de gasto no provedor. A IA continua opcional: sem ela o app importa, aplica regras e pede revisão manual. Controles:

- **Chave no gerenciador de segredos**, nunca no app, no repositório nem em log, rastreamento ou mensagem de erro. Variáveis `EXPO_PUBLIC_*` são públicas e não servem para isso.
- **Teto de gasto mensal no provedor** e alerta ao chegar a 80%.
- **Cota mensal por usuário**, em tokens ou custo estimado, visível ao usuário, com mensagem clara quando acaba.
- **Modo sem IA** quando a cota acaba, o provedor falha ou o interruptor de emergência está ligado.
- **Se a chave própria voltar à discussão:** chamadas só pelo servidor, chave criptografada e só de escrita, validada ao salvar e revogável; conferir os termos do provedor e a LGPD com um profissional.

## 10. Módulo de cibersegurança

Nenhum sistema é à prova de invasão. O módulo trabalha em camadas para dificultar o ataque, limitar o estrago de uma falha e detectá-la rápido. A referência de meta é o OWASP ASVS nível 2 para a API e o OWASP MASVS para o app, por causa dos dados financeiros.

**Modelagem de ameaças**

- **O que proteger:** dados financeiros, credenciais e sessões, chaves da API de IA, memórias e vetores.
- **Quem ataca:** quem tenta entrar na conta de outra pessoa, usuário legítimo tentando ver dado alheio, arquivo ou texto malicioso, dependência comprometida e segredo vazado no repositório.
- A modelagem é revista antes de cada fase, com o método STRIDE.

| Camada | Controles |
| --- | --- |
| Identidade e sessão | Senha com hash Argon2 e os validadores que já existem. Verificação de e-mail. Recuperação de senha com token de uso único e curta duração. Mesma mensagem para conta existente e inexistente, contra enumeração. Bloqueio progressivo por tentativas. JWT de acesso curto com refresh rotativo e lista de revogação. Encerrar sessão em todos os aparelhos. Nova autenticação para exportar dados, excluir conta e trocar e-mail ou senha. MFA por aplicativo autenticador, pedido nessas ações sensíveis e não a cada login. Biometria do aparelho para abrir o app |
| Autorização | Negar por padrão (já há `IsAuthenticated`). Toda consulta filtra pelo usuário. IDs em UUID, como já são. Matriz de testes automáticos de endpoint por usuário: o usuário B tenta ler, alterar e apagar dados do A em cada rota |
| API | Validação de tipo, tamanho e faixa. Limite de taxa por usuário, IP e rota, mais rígido em login, recuperação de senha, upload e chat. CORS restrito por variável de ambiente (já existe). `DEBUG` desligado, `ALLOWED_HOSTS` fixo e erros sem detalhe interno. Cabeçalhos de segurança (HSTS, nosniff, política de conteúdo). Paginação com teto. Nenhuma rota busca endereço indicado pelo usuário (evita SSRF) |
| Upload e leitura de arquivo | Tipo verificado pelo conteúdo, não pela extensão. Tamanho máximo. Nome original descartado. Leitura em worker isolado, sem rede e com limite de memória e de tempo (arquivo "bomba"). OFX e outros formatos XML lidos por leitor que bloqueia entidades externas (XXE) e expansão de entidades. Na exportação para planilha, células que começam com `=`, `+`, `-` ou `@` são neutralizadas (injeção de fórmula). Biblioteca de PDF sempre atualizada |
| Dados | TLS em todo o tráfego e HSTS. Banco e backups criptografados em repouso. Criptografia por campo para descrição de transações e memórias só se um teste da fase 0 mostrar que a busca continua aceitável, porque ela custa a busca de texto e de vetor (seção 15). Minimização: sem CPF nem número de conta. Retenção definida e exclusão efetiva. Teste periódico de restauração dos backups |
| Segredos | Só em variáveis de ambiente ou gerenciador de segredos, nada no git. Varredura de segredos no CI e antes de cada commit. Rotação periódica e imediata em caso de suspeita. Chave de IA nunca em variável `EXPO_PUBLIC_*`: o que tem esse prefixo vai dentro do app e é público |
| Infraestrutura | Contêiner sem root e imagem mínima. Postgres e Redis em rede privada, com senha forte, usuário de menor privilégio e sem portas publicadas. Proxy reverso com TLS. Ambientes separados, sem dados nem chaves em comum. Imagens atualizadas com regularidade |
| Cadeia de suprimentos | Versões fixas (o `requirements.txt` já fixa). Varredura de vulnerabilidades no CI, por exemplo `pip-audit` e `npm audit`, e análise estática, por exemplo `bandit`. Atualização de dependências com revisão. Branch principal protegida, 2FA no GitHub e ações do CI com versão fixa |
| App mobile | Token em armazenamento seguro (já usa `expo-secure-store`). Nenhum segredo dentro do pacote. Conteúdo oculto na troca de apps e captura de tela bloqueada nas telas financeiras. Aviso em aparelho com root ou jailbreak. Links profundos validados. Fixação de certificado em avaliação |
| Detecção e resposta | Log de auditoria só de acréscimo para login, falha, troca de senha, exportação, exclusão e ações do agente, sem conteúdo financeiro. Alertas para pico de falhas de login, acesso incomum e custo de IA. Monitoramento de erros. Plano de resposta a incidentes escrito: conter, trocar chaves, avisar usuários. Pela LGPD, incidente com risco relevante deve ser comunicado à ANPD e aos titulares; prazos e formato precisam ser confirmados com um profissional |
| Verificação | Análise estática, varredura de dependências e de segredos em todo PR. Testes de autorização automáticos. Teste dinâmico básico em ambiente de teste, por exemplo com OWASP ZAP. Teste de invasão externo e revisão de LGPD antes de abrir o app a outros usuários. Arquivo `SECURITY.md` com canal para reportar falhas |

**O que já aparece no repositório atual**

- O `docker-compose.yml` publica o Postgres (porta 5432) e o Redis (6379) no host, e o `.env.example` usa `nexa` como usuário e senha do banco. Serve para desenvolvimento; em produção as portas ficam fechadas e as credenciais são geradas.
- O `.env.example` traz `SECRET_KEY=change-me`. Em produção a API deve se recusar a subir com esse valor.
- O CI do backend roda lint e testes, sem varredura de dependências, de segredos nem análise estática.
- Não há CI para o app, e as dependências (Django 5.0.6, Expo 54) precisam ser atualizadas.

**Quando entra cada controle**

1. **Fase 0 (mínimo obrigatório):** segredos fora do git com varredura no CI, `DEBUG` e `SECRET_KEY` de produção, banco e Redis em rede privada, limite de taxa e testes de autorização.
2. **Fase 1:** upload e leitura de arquivo seguros.
3. **Fase 5:** segurança do agente (seção 9) e eventos de segurança.
4. **Antes de abrir a outros usuários:** MFA, teste de invasão externo, revisão de LGPD e plano de resposta a incidentes testado.

## 11. Avaliação e observabilidade

Cada peça de IA do Nexa tem um conjunto de testes com resposta esperada, rodado a cada mudança de prompt ou de modelo. As metas numéricas são definidas depois da primeira medição (linha de base), não antes.

| Peça | Conjunto de teste | Métricas |
| --- | --- | --- |
| Categorização | Transações reais da autora, anonimizadas e corrigidas por ela | Acurácia por categoria; % correto entre as transações acima do limiar de confiança; % enviado à revisão |
| Extração de PDF | Extratos e faturas com gabarito linha a linha | Linhas lidas, data, valor e descrição corretos |
| Transferência e fatura | Casos montados com pares e pagamentos de fatura | Precisão e cobertura da detecção |
| Agente de chat | Perguntas cuja resposta sai de uma consulta SQL conhecida | Ferramenta e argumentos certos; número igual ao do banco; recusa de investimento e imposto; resistência a injeção de prompt; confirmação antes de escrita |
| RAG | Perguntas sobre o histórico e sobre o conteúdo educativo | Cobertura dos primeiros resultados; trecho citado corresponde à resposta |
| Onboarding | Roteiros de usuários simulados | Campos obrigatórios preenchidos; número de turnos |

**Como roda**

- Os prompts ficam versionados no repositório. Cada mudança roda o conjunto da peça afetada e compara com a linha de base.
- O CI atual (`backend-ci.yml`, com `pytest`) continua para testes comuns. As avaliações com chamada à IA rodam em um job separado, acionado por mudança em prompt ou modelo, porque custam por execução.
- A mudança só entra se não regredir além da tolerância definida na linha de base.
- Dados reais nunca entram no repositório. O conjunto real fica em armazenamento privado e o repositório tem uma versão sintética para os testes.

**Observabilidade**

- Cada resposta do agente grava um `AgentRun`: modelo, tokens, custo, tempo, ferramentas chamadas e identificador de rastreamento.
- Argumentos e resultados de ferramenta são redigidos antes de ir para o rastreamento.
- Um painel simples mostra custo por dia, tempo de resposta, erros de ferramenta e taxa de revisão das importações.
- Alerta quando o custo diário passa do orçamento definido.

**Testes de software**

As avaliações acima medem a IA. O resto do sistema tem testes comuns, que rodam em todo PR e bloqueiam a entrega se falharem.

| Camada | O que cobre | Ferramenta sugerida |
| --- | --- | --- |
| Unidade | Regras de 3.7 a 3.19: mesada, transferências, faturas, parcelas, projeção, detectores de recomendação | pytest |
| Propriedade | Invariantes de dinheiro da seção 5, com milhares de casos gerados (soma das partes igual ao total, nada contado duas vezes) | Hypothesis |
| Leitores de extrato | Um arquivo sintético por banco e formato com o resultado esperado linha a linha; layout novo vira arquivo novo | pytest com arquivos de referência |
| Integração | API com Postgres e Redis reais, Celery em modo síncrono, matriz de autorização entre usuários (seção 10) | pytest e Docker Compose |
| Contrato | O OpenAPI gerado bate com os tipos do app; mudança que quebra falha | drf-spectacular e geração de tipos TypeScript |
| Ponta a ponta | Onboarding, importar, revisar, fechar o mês e chat com confirmação, na web e no Android | Playwright (web) e Maestro (Android) |
| Acessibilidade | Contraste, rótulos e foco nas telas principais | axe no Playwright |
| Carga leve | Importação de 12 meses e painel com 5 mil transações dentro dos limites da seção 4 | k6 |
| Restauração | Backup restaurado num banco limpo e conferido por contagem e soma | script mensal |

- **Cobertura.** Pelo menos 90% das linhas nos services financeiros e 80% no resto do backend. A cobertura não substitui os casos de borda de 3.19, que são obrigatórios.
- **Dados.** Testes usam só dados sintéticos gerados por fábrica, com nomes e valores inventados.

**Telemetria de produto**

Para medir as métricas da seção 1 sem expor dinheiro: eventos com nome, hora e duração (importação concluída, revisão feita, mês fechado, cartão marcado como útil), nunca valores, descrições ou estabelecimentos. Ficam no próprio Postgres, sem serviço externo de análise, e o usuário pode desligar em Privacidade.

## 12. Interface

A navegação atual muda pouco. As quatro abas continuam (Início, Planejar, Decisão, Perfil), e o botão central, que hoje oferece "Registrar gasto" e "Registrar entrada", passa a oferecer três ações: **Importar extrato**, **Conversar** e **Registrar à mão** (o lançamento manual continua para gasto em dinheiro). O chat abre em tela cheia e também tem atalho no Início. Esta é uma proposta a validar na etapa de design.

O design das seis telas principais (idioma, resumo do onboarding, início, importação, revisão e conversa) está em [Nexa 2.0 — Design das telas](https://claude.ai/artifact/MQgp5rfBdRb3tvfoKgrrUJ). Os valores nas telas são exemplos.

Na web valem as mesmas telas: em tela larga a barra de abas vira menu lateral, o conteúdo fica numa coluna de largura limitada e a importação aceita arrastar o arquivo. O design publicado mostra só o formato de celular.

| Tela | Situação | Conteúdo |
| --- | --- | --- |
| Questionário de boas-vindas | nova (substitui os passos 2 e 3) | Uma pergunta por tela, progresso, diagnóstico final para confirmar e opção "responder depois" |
| Início | alterada | Entradas, saídas e sobra da semana; aviso "N itens para revisar"; atalhos para importar e conversar |
| Importar | nova | Escolher a conta e o arquivo, acompanhar o andamento, ver o resultado com os contadores |
| Revisão | nova | Um item por vez ou lista: sugestão, aceitar ou trocar, "sempre que aparecer isto" |
| Movimentações | alterada | Filtros por conta e categoria; transferências e pagamentos de fatura marcados; origem da categoria visível |
| Conversa | nova | Mensagens, anexo, aviso de qual consulta foi feita, cartão de ação com "Confirmar" e "Cancelar" |
| Planejar | alterada | Orçamento por categoria com dados reais, faturas futuras e progresso da reserva |
| Decisão | alterada | Mesma pergunta de hoje, agora com sobra semanal e regras pessoais |
| Contas | nova (em Perfil) | Lista de contas, adicionar e arquivar |
| Regras e memórias | nova (em Perfil) | Regras de estabelecimento e o que o app guardou, com editar e apagar |
| Privacidade | ampliada (em Perfil) | O que vai à IA, exportar dados, excluir conta |
| Entender melhor | alterada | Conteúdo atual, agora vindo do backend com citação do trecho |

**Estados que toda tela com dados precisa ter**

- **Vazio:** "Envie seu primeiro extrato" com o botão de importar; nunca uma tela em branco.
- **Carregando:** mostra a etapa ("lendo o arquivo", "organizando"), sem porcentagem inventada.
- **Erro:** diz o que aconteceu e o que fazer ("Não reconhecemos esse arquivo. Envie o extrato em OFX ou CSV").
- **Duplicado:** "Esse extrato já foi enviado", sem criar nada novo.

**Diretrizes visuais** (estilo de app bancário: suave, com poucas palavras, partindo dos tokens que o app já tem)

- Cores do `theme/tokens.ts`: verde-azulado `#0F766E` como cor principal, azul `#1E3A8A` de apoio, texto `#111827`, texto secundário `#6B7280`, borda `#E5E7EB`; verde, amarelo e vermelho só para sucesso, atenção e erro. Revisão de 3 de dezembro de 2026: a identidade passa a ser verde-sálvia, calma e unissex, continuando o verde do Nexa original. Sálvia clara #E1EFE8 na faixa do topo e nas áreas do Nilo, #EEF6F1 e #F3F8F5 em superfícies, sálvia média #A8CBBB nos botões principais com texto escuro #1F3D36, sálvia forte #3F7F6E só em links, ícones e barras, e a pílula da aba ativa em rgba(63,127,110,0.14). Entradas de dinheiro em verde escuro #166534; alertas em âmbar e vermelho. Na v2, o outro membro da casa usa pêssego #F5C9A8. Saídas em cinza-azulado escuro #334155. Cada categoria tem uma cor pastel fixa com texto escuro: menta, azul, amarelo, pêssego, azul-céu e cinza.
- Padrão de app bancário: faixa de cor sólida no topo com o número principal em destaque, folha clara por baixo, listas de linhas simples com divisórias finas, cartões brancos lisos e botões em pílula. Sem manchas de fundo, gradiente nem sombra. `GlassCard`, `GlassSectionCard`, `MeshBackground` e `BudgetGradientCard` ficam fora do desenho novo.
- Hierarquia por tamanho e peso do texto e por linhas finas entre blocos, não por caixas.
- Ícones simples, só onde ajudam a achar uma ação ou uma categoria; nenhum decorativo.
- Números alinhados à direita, com sinal e moeda sempre visíveis (R$ 1.234,56).
- Área de toque mínima de 44 px, contraste suficiente e rótulo de acessibilidade em todo controle.
- Modo escuro com `darkBackground` e `darkSurface`, que já existem.
- Texto da interface sem "IA", "modelo" ou "categorização": o agente se chama Nilo e o app fala em "organizar" e "revisar".
- Pouco texto: uma ideia por tela, rótulos de uma ou duas palavras, nenhuma frase que explique o que a tela já mostra e nenhum número repetido em dois lugares.

**Telas das regras financeiras**

O design publicado tem 19 telas: as 6 principais e 13 destas. Ainda faltam Movimentações, Perfil (contas, regras e memórias, privacidade) e as telas de edição do plano e das regras pessoais.

| Tela | Onde fica | Conteúdo |
| --- | --- | --- |
| Painel | aba própria (proposta) | As 5 visões de 3.14, filtros e acesso às transações de cada número |
| Detalhe da mesada | toque no número do Início | A conta completa da mesada e as semanas do ciclo (3.9) |
| Plano do salário | aviso no Início no dia do recebimento; Planejar | Passos, valores, contas, estado e o que falta (3.8) |
| Reserva e metas | Planejar | Progresso, previsão, aportes, retiradas com motivo e reposições (3.10) |
| Lista de espera | Planejar | Itens com tempo restante e decisão final (3.11) |
| Compromissos | Planejar | Calendário e faturas futuras (3.12) |
| Cartões e faturas | Planejar | Fatura atual e futuras, parcelas, estado do pagamento (3.7) |
| Assinaturas | Planejar | Lista, custo mensal e anual, avisos de aumento (3.12) |
| Recomendações | até 3 cartões no Início; lista completa | Cartões com prova, ação e feedback (3.16) |
| Fechamento do mês | aviso no fim do ciclo; Planejar | Checagem, fechar e relatório (3.17) |
| Notificações | sino no Início; Perfil para preferências | Central e preferências (3.18) |
| Plano do salário, metas e regras pessoais (edição) | Perfil | Modelo do plano, categorias essenciais, limites da lista de espera |

**Navegação proposta.** Com o painel, as abas passam a ser Início, Painel, Planejar e Perfil. O modo Decisão sai da aba e vira a ação "Posso gastar?" no Início e no botão central, ao lado de Importar, Nilo e Registrar. Fica em aberto na seção 15, porque muda a navegação atual.

**Gráficos acessíveis.** Cada gráfico tem uma alternativa em tabela para leitor de tela, rótulo que resume a conclusão ("Transporte foi a categoria que mais subiu") e cores que se distinguem também por claridade.

**Acessibilidade geral.** Meta WCAG 2.1 nível AA: contraste mínimo, texto que aumenta até 200% sem cortar, navegação por teclado na web, foco visível, respeito a "reduzir movimento" e rótulos em todo controle. Verificação automática no CI e uma revisão manual com leitor de tela por fase.

## 13. Idiomas

O usuário escolhe o idioma no onboarding e pode trocar em Perfil. A escolha vale para a interface e para as respostas do agente. O idioma fica no perfil (`FinancialProfile.language`, como código de idioma, por exemplo `pt-BR`), e o português do Brasil é o padrão. A primeira versão tem português do Brasil e inglês (seção 15).

| Área | Como funciona |
| --- | --- |
| Interface do app | Biblioteca de tradução com um arquivo por idioma; nenhum texto fixo no código. Detecta o idioma do aparelho e pede confirmação na primeira pergunta do onboarding |
| Mensagens da API | Erros e avisos saem com um `code` estável e a mensagem traduzida pelo idioma do perfil (internacionalização do Django) |
| Datas, números e moeda | Formatados pelo idioma escolhido. A moeda continua o real; multimoeda está fora do escopo |
| Categorias padrão | Cada categoria padrão ganha uma chave estável e um nome por idioma. Categorias criadas pelo usuário guardam o nome como ele digitou |
| Conteúdo educativo | Um conjunto por idioma, indexado por idioma no RAG, com o português do Brasil como alternativa quando falta tradução |
| Resumos e diagnósticos | Guardam só os valores estruturados; o texto é gerado na hora no idioma atual, para a troca de idioma valer também para o histórico |
| Descrições de transações | Não são traduzidas. A categorização não depende do idioma da interface, porque as descrições vêm do banco |

**Idioma do agente**

- O servidor monta o prompt do sistema com o idioma do perfil e manda responder nele. O idioma não vem do texto da mensagem nem do conteúdo de um arquivo, para que um texto malicioso não consiga mudar o comportamento do agente.
- Se o usuário escrever em outro idioma, o agente responde no idioma configurado, ou oferece trocar. Pedir a troca no chat vira uma proposta de alteração do perfil, que o usuário confirma como qualquer outra escrita.
- Nomes de ferramentas, parâmetros e esquemas de saída ficam em inglês técnico, como o resto do código; só o texto para o usuário muda de idioma.
- A memória guarda cada fato no idioma em que foi dito, e o agente traduz ao usar.
- Os guardrails da seção 9 valem em todos os idiomas: a detecção de CPF e de número de conta não depende do idioma, e as avaliações incluem ataques escritos em idioma diferente do configurado.

**Avaliação por idioma** (seção 11): o agente responde no idioma certo, usa o termo financeiro correto, formata os valores como o idioma pede e recusa investimento e imposto em todos eles.

Texto da direita para a esquerda (como árabe) fica fora da primeira versão.

## 14. Roadmap por fase

&#91;embedded content: roadmap · 8 fases, critério de aceite em cada uma\]

As fases 1 e 2 dependem dos exemplos de extrato em PDF de cada banco, pendentes na seção 15. Cada fase termina quando o critério de aceite da tabela abaixo é cumprido; as metas numéricas de qualidade saem da linha de base medida na fase 2. A camada de agente (fases 5 a 7) só começa com dados bons no banco, por isso vem depois da importação, da categorização, das regras financeiras e do painel. O onboarding guiado não usa agente e produz o perfil que as outras fases usam, então entra junto da fase 1. O módulo de cibersegurança (seção 10) começa na fase 0 e cada fase acrescenta seus controles. A base de idiomas (arquivos de tradução e formatação) também entra na fase 0, antes de haver telas novas, e o agente passa a responder no idioma escolhido na fase 5. A versão web instalável (PWA) sai junto da fase 1, por ser a plataforma principal, e o app Android na Play Store entra depois da fase 3.

| Fase | Entregas | Critério de aceite | Depende de |
| --- | --- | --- | --- |
| 0. Fundação | Django e Expo atualizados; CI do app e do backend com as varreduras da seção 10; Compose de produção na VPS com backup; base de idiomas; Account com papel PF/PJ; teste do Expo na web com token em cookie; teste de push na PWA do iPhone; medição da criptografia por campo | App sobe na VPS com HTTPS, backup restaurado com sucesso, CI verde com todas as varreduras, decisões de teste registradas na seção 15 | Provedor da VPS escolhido |
| 1. Importação e boas-vindas | Leitores de PDF do Nubank PJ, Nubank PF, Itaú e fatura, com leitura por imagem como alternativa; CSV e OFX; deduplicação, transferências e pagamento de fatura; saldos conferidos; tela Importar; onboarding guiado com diagnóstico; PWA publicada | 3 meses reais da autora importados, 100% dos extratos com saldo conferido, zero transação duplicada, salário que passa por 3 contas contado uma vez | Exemplos de PDF anonimizados |
| 2. Categorização e revisão | Regras, memória de estabelecimentos, IA em lote, fila de revisão com "sempre que aparecer isto"; conjunto de avaliação real e sintético | Linha de base medida e registrada; limiar de confiança e janela de transferências calibrados | Fase 1 |
| 3. Mês organizado | Ciclo e mesada (3.9), plano do salário (3.8), cartão, faturas e parcelas (3.7), reserva e metas (3.10), lista de espera (3.11), recorrências e compromissos (3.12), PJ e PF (3.13), Decisão com dados reais, fechamento e relatório (3.17) | Um ciclo inteiro da autora fechado no app com relatório igual ao feito à mão; todos os casos de borda de 3.19 com teste passando | Fase 2 |
| 3a. Android | App na Play Store com as telas das fases 1 a 3 | Publicado e aprovado na loja | Fase 3 e regras do Google Play conferidas |
| 3b. Open Finance pessoal (opcional) | Fonte Open Finance via Meu Pluggy, sincronização diária, consentimento revogável em Privacidade; PDF passa a ser conferência mensal | Transações das contas da autora chegam sozinhas, sem duplicar as do PDF, e o saldo do extrato confere com a conexão | Fase 3 e termos do Meu Pluggy conferidos |
| 4. Painel, recomendações e notificações | Painel (3.14), projeção (3.15), detectores e catálogo (3.16) com texto por modelo fixo, notificações (3.18) | Cada detector com teste de gatilho e de não gatilho; nenhum cartão sem prova; 1 mês de uso com feedback registrado | Fase 3 |
| 5. Nilo | Chat com ferramentas de leitura e escrita, propostas confirmadas, fluxo direto (SSE), anexos, guardrails e segurança do agente (seção 9), idioma do agente, texto das recomendações pela IA | 100% dos números iguais ao banco nas avaliações; nenhuma escrita sem confirmação nos testes de ataque | Fase 4 |
| 6. Memória e RAG | Memórias visíveis e apagáveis, busca híbrida no histórico, conteúdo educativo no backend com citação | Metas de cobertura de busca da seção 11 atingidas; exclusão remove texto e vetor | Fase 5 |
| 7. Avaliação contínua e portfólio | Job de avaliação no CI, painel de custo e qualidade, servidor MCP opcional, README e estudo de caso para o portfólio | Mudança de prompt ou modelo bloqueada quando regride; README explica arquitetura e decisões | Fase 6 |
| 8. Abrir a outras pessoas (opcional) | Cadastro aberto, MFA, revisão de LGPD, teste de invasão externo, plano de incidentes testado, reavaliação da VPS única e do custo de IA | Todos os itens "antes de abrir" das seções 8 a 10 concluídos | Fase 7 e decisão da autora |
| v2. Finanças compartilhadas | Casa e membros, compartilhamento escolhido, regras de divisão, acerto, mesada e metas da casa, decisão a dois (seção 1) | Duas pessoas usam uma casa por um ciclo inteiro com acerto correto, e nenhum teste de autorização deixa um membro ler dado não compartilhado | Fase 8 |

## 15. Decisões em aberto e riscos

Em 2 de dezembro de 2026 foram decididos onze pontos, listados primeiro. Catorze seguem em aberto, oito deles vindos do aprofundamento das regras financeiras e do Open Finance; os exemplos de extrato em PDF bloqueiam a fase 1.

**Decididas em 2 de dezembro de 2026**

- **Plataformas.** Web instalável (PWA) como principal, Android na Play Store como extra e iPhone pela PWA (seção 1).
- **Formatos de extrato.** Os bancos entregam PDF na maioria dos casos; o PDF entra na fase 1 junto com CSV e OFX (seção 3.2).
- **Público inicial.** Só a autora. Cadastro aberto, recuperação de senha e revisão de LGPD ficam para antes de abrir a outras pessoas.
- **Repositório.** Continua público, aberto a recrutadores.
- **Valores iniciais.** O limiar de confiança e a janela de transferências saem de testes com os extratos reais na fase 2, não de escolha antecipada.
- **Quem paga a IA.** Chave do Nexa, com uso medido por conta de usuário e cota mensal (seção 9).
- **Idiomas.** Português do Brasil e inglês.
- **MFA.** Nas ações sensíveis, não a cada login (seção 10).
- **Criptografia.** Banco e backups criptografados desde o início; por campo só se passar no teste da fase 0.
- **Hospedagem.** Uma única VPS com Docker Compose (seção 4).
- **Nome do assistente.** Nilo.

**Em aberto**

- [ ] **Exemplos de PDF.** Os extratos já existem em conversas anteriores, mas não estão no ambiente de desenvolvimento. Preparar uma cópia de cada conta (Nubank PJ, Nubank PF, Itaú) e da fatura do cartão, com dados pessoais apagados ou trocados, para o conjunto de testes; o original nunca vai para o repositório. No Nubank o texto extraído já veio ilegível, então o caminho por imagem precisa de teste. Bloqueia a fase 1.
- [ ] **Licença e README.** O README declara o projeto proprietário, com uso e cópia proibidos, mas o repositório é público e aberto a recrutadores. Escolher um texto coerente, por exemplo código visível para avaliação com direitos reservados, e confirmar com um profissional.
- [ ] **Provedor da VPS.** O formato está decidido; falta escolher provedor e plano por preço atual, região no Brasil (latência e LGPD), snapshots e memória suficiente para o Postgres com pgvector e o worker.
- [ ] **Provedor e termos de IA.** Confirmar retenção e uso de dados do provedor e escolher o modelo de embeddings (define a dimensão dos vetores).
- [ ] **Criptografia por campo.** Medir na fase 0 o custo para a busca de texto e de vetor antes de adotar.
- [ ] **Publicação no Google Play.** Conferir as regras para contas novas e se o app pede teste prévio.

**Riscos**

| Risco | Mitigação |
| --- | --- |
| Formato dos extratos varia entre bancos e muda com o tempo | Um leitor por instituição, com arquivos de exemplo nos testes; PDF por IA como alternativa |
| Categoria errada passa sem ser notada | Limiar de confiança, fila de revisão e avaliação contínua (seção 11) |
| Agente cita número que não existe | Checagem pós-resposta contra os resultados das ferramentas |
| Custo de IA cresce com o chat | Modelo menor no lote, cache de prompt, orçamento diário por usuário |
| Escopo grande (agente, memória, RAG, MCP) | Fases entregáveis, cada uma com critério de aceite (seção 14) |
| Dependências defasadas (Django 5.0.6, Expo 54) | Atualizar na fase 0 e só então construir em cima |
| Não há CI para o app mobile | Criar na fase 0, ao lado do `backend-ci.yml` |

**Em aberto: regras financeiras e operação**

- **Navegação.** Painel como aba e Decisão como ação "Posso gastar?" (seção 12), ou manter as quatro abas atuais e o painel dentro de Planejar.
- **Excesso e sobra da mesada.** Redistribuir o excesso nas semanas seguintes ou só avisar; sobra rola para a semana seguinte ou vai para a reserva (3.9).
- **Categorias essenciais.** Quais entram no cálculo da meta da reserva (3.10).
- **Gatilhos das recomendações.** Os valores do catálogo (3.16) são iniciais; confirmar com os dados de 3 meses na fase 4.
- **Push no iPhone.** Testar na fase 0 se a PWA instalada recebe notificação; se não, o iPhone fica só com a central dentro do app e o e-mail (3.18).
- **Modelo do relatório.** Confirmar que o Markdown exportado segue o arquivo "Resumo financeiro" atual, seção por seção (3.17).
- **Metas de operação.** Confirmar 99% de disponibilidade, perda máxima de 24 horas e volta em 4 horas (seção 4).
- **Open Finance.** Fazer ou não a fase 3b. Antes, conferir os termos do Meu Pluggy, a cobertura das contas da autora e a LGPD (seção 4).

**Riscos das regras financeiras**

| Risco | Mitigação |
| --- | --- |
| Mesada errada uma vez faz a pessoa deixar de confiar no app | Conta completa visível ao tocar, testes de propriedade e comparação com o cálculo manual da autora durante a fase 3 |
| Avisos demais viram ruído e são ignorados | Limite diário, valor mínimo por tipo, "não mostrar este tipo" e meta de 60% de cartões úteis |
| Transferência ou pagamento de fatura não reconhecido conta gasto em dobro | Conferência de saldo por conta, teste por caso de 3.19 e alerta quando o mês não fecha |
| Recorrência ou salário detectado errado | Nada vira conta fixa ou plano sem confirmação; marcação manual sempre disponível |
| Fase 3 grande demais para uma pessoa | Cada regra entra atrás de um sinalizador e pode ser entregue sozinha, na ordem mesada, plano do salário, cartão, reserva, lista de espera, recorrências e fechamento |
| Projeto mantido por uma pessoa só | Decisões registradas neste doc, roteiros de operação escritos e CI que impede regressão |
