export type EducationTopic = {
  id: string;
  track: 'apertado' | 'organizar' | 'futuro';
  title: string;
  subtitle: string;
  readTimeMinutes: number;
  icon: string;
  accent: 'primary' | 'income' | 'expense' | 'blue' | 'indigo';
  sections: Array<{
    heading: string;
    body: string;
    bullets?: string[];
  }>;
  cta?: { label: string; action: 'create_expense' | 'create_income' | 'planning' | 'decision' };
  disclaimer?: string;
};

export const educationContent: EducationTopic[] = [
  {
    id: 'apertado-antes-do-mes',
    track: 'apertado',
    title: 'O que fazer quando o dinheiro acaba antes do mês',
    subtitle: 'Um plano curto para atravessar o período sem desespero.',
    readTimeMinutes: 3,
    icon: 'savings',
    accent: 'expense',
    sections: [
      {
        heading: 'Respire e olhe o essencial',
        body:
          'Quando o dinheiro acaba antes do mês, o primeiro passo é reduzir a pressão. Vamos por partes. Hoje você só precisa olhar o essencial.',
      },
      {
        heading: 'Veja o que falta para fechar o mês',
        body:
          'Pegue o saldo disponível e o número de dias que faltam. Isso vira um teto diário simples e realista.',
        bullets: ['Exemplo: faltam 10 dias e você tem R$ 120.', 'Seu teto vira R$ 12 por dia.'],
      },
      {
        heading: 'Segure o que é flexível',
        body:
          'Gastos variáveis são o lugar mais rápido para aliviar o mês. Não precisa cortar tudo, só ajustar o que não é prioridade agora.',
        bullets: ['Alimentação fora de casa', 'Assinaturas que você quase não usa', 'Compras por impulso'],
      },
      {
        heading: 'Converse com o calendário',
        body:
          'Se existir alguma conta que pode ser adiada ou negociada, anote o novo prazo. Isso dá fôlego e clareza.',
      },
      {
        heading: 'Um passo prático agora',
        body:
          'Registre os gastos de hoje. O simples ato de registrar já reduz o automático e dá controle.',
      },
    ],
    cta: { label: 'Registrar gasto', action: 'create_expense' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'apertado-corte-inteligente',
    track: 'apertado',
    title: 'Como cortar gastos sem sofrimento (o corte inteligente)',
    subtitle: 'Cortar sem culpa e sem sensação de castigo.',
    readTimeMinutes: 3,
    icon: 'content-cut',
    accent: 'expense',
    sections: [
      {
        heading: 'Corte o que incomoda menos',
        body:
          'O corte inteligente é aquele que você sente pouco. Ele vem de trocas simples, não de proibições.',
      },
      {
        heading: 'Trocas pequenas valem muito',
        body:
          'Pequenos ajustes repetidos somam um valor grande no mês.',
        bullets: ['Trocar delivery por mercado 2 vezes', 'Cancelar uma assinatura por 30 dias'],
      },
      {
        heading: 'Defina um teto claro',
        body:
          'Em vez de “parar de gastar”, diga “até R$ 80 por semana” para algo específico. Fica mais leve e possível.',
      },
      {
        heading: 'Inclua um pequeno sim',
        body:
          'Escolha uma coisa que você não vai cortar. Isso ajuda a manter o plano por mais tempo.',
      },
      {
        heading: 'Exemplo simples',
        body:
          'Se você gasta R$ 25 por dia em lanches, tente R$ 15 por dia. No mês, a diferença pode passar de R$ 300.',
      },
    ],
    cta: { label: 'Registrar gasto', action: 'create_expense' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'apertado-negociar-contas',
    track: 'apertado',
    title: 'Negociar contas: um roteiro curto que funciona',
    subtitle: 'Um passo a passo rápido para pedir desconto ou prazo.',
    readTimeMinutes: 4,
    icon: 'call',
    accent: 'expense',
    sections: [
      {
        heading: 'Prepare em 2 minutos',
        body:
          'Tenha em mãos o valor da conta, a data de vencimento e quanto você consegue pagar agora.',
      },
      {
        heading: 'Use uma frase simples',
        body:
          'Você pode dizer algo como: “Quero pagar, mas preciso de um desconto ou um novo prazo. Qual a melhor opção?”',
      },
      {
        heading: 'Peça duas opções',
        body:
          'Sempre pergunte por pelo menos duas alternativas. Isso aumenta sua chance de achar algo que caiba no mês.',
        bullets: ['Desconto à vista', 'Parcelamento sem juros', 'Prorrogação do vencimento'],
      },
      {
        heading: 'Se não der, combine um plano',
        body:
          'Mesmo sem desconto, combine o que você consegue pagar agora e o restante depois.',
      },
      {
        heading: 'Registre para lembrar',
        body:
          'Depois da negociação, anote o novo valor e a nova data. Isso evita surpresa.',
      },
    ],
    cta: { label: 'Planejar', action: 'planning' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'organizar-ver-dinheiro',
    track: 'organizar',
    title: 'Um jeito simples de ver para onde seu dinheiro vai',
    subtitle: 'Organização sem planilha complicada.',
    readTimeMinutes: 3,
    icon: 'visibility',
    accent: 'primary',
    sections: [
      {
        heading: 'Escolha poucas categorias',
        body:
          'Comece com poucas categorias para entender o básico. Menos categorias = mais clareza.',
        bullets: ['Moradia', 'Alimentação', 'Transporte', 'Contas', 'Lazer'],
      },
      {
        heading: 'Registre por 3 dias',
        body:
          'Três dias já mostram um padrão. Não precisa esperar o mês inteiro.',
      },
      {
        heading: 'Veja o que se repete',
        body:
          'Procure o que aparece quase todo dia. Essas são as chaves do seu mês.',
      },
      {
        heading: 'Ajuste sem culpa',
        body:
          'Se algo está alto, ajuste um pouco. Um passo por vez funciona melhor que uma virada total.',
      },
      {
        heading: 'Ação rápida',
        body:
          'Registre as próximas despesas. Isso já cria o hábito.',
      },
    ],
    cta: { label: 'Registrar gasto', action: 'create_expense' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'organizar-categorias-sentido',
    track: 'organizar',
    title: 'Categorias que fazem sentido (e como não exagerar nelas)',
    subtitle: 'Organize o que importa sem se perder.',
    readTimeMinutes: 3,
    icon: 'category',
    accent: 'indigo',
    sections: [
      {
        heading: 'Menos é mais',
        body:
          'Categorias demais viram bagunça. Use poucas e claras.',
      },
      {
        heading: 'Base simples',
        body:
          'Uma base funciona bem para quase todo mundo.',
        bullets: ['Essenciais (moradia, contas)', 'Dia a dia (alimentação, transporte)', 'Bem-estar (lazer, saúde)'],
      },
      {
        heading: 'Evite duplicar',
        body:
          'Se um gasto pode entrar em duas categorias, escolha uma e mantenha sempre nela.',
      },
      {
        heading: 'Exemplo real',
        body:
          'Se você gasta R$ 600 com mercado e R$ 200 com delivery, junte tudo em Alimentação. Isso dá mais clareza.',
      },
      {
        heading: 'Ação rápida',
        body:
          'Ajuste suas categorias principais e siga com elas por duas semanas.',
      },
    ],
    cta: { label: 'Planejar', action: 'planning' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'organizar-planejamento-possivel',
    track: 'organizar',
    title: 'Como criar um planejamento que você consegue manter',
    subtitle: 'Planejamento leve, sem pressão.',
    readTimeMinutes: 4,
    icon: 'event-note',
    accent: 'primary',
    sections: [
      {
        heading: 'Comece pelo teto',
        body:
          'Defina quanto você pode gastar no mês. Não precisa ser perfeito, só possível.',
      },
      {
        heading: 'Use um mês real',
        body:
          'Pegue os últimos gastos como base. Ajuste pouco e vá melhorando aos poucos.',
      },
      {
        heading: 'Deixe um espaço',
        body:
          'Reserve um valor pequeno para imprevistos. Isso evita estresse.',
        bullets: ['Exemplo: 5% a 10% do total'],
      },
      {
        heading: 'Revise toda semana',
        body:
          'Uma revisão rápida ajuda a corrigir o rumo antes que o mês acabe.',
      },
      {
        heading: 'Ação rápida',
        body:
          'Crie um limite simples para alimentação e transporte agora.',
      },
    ],
    cta: { label: 'Planejar', action: 'planning' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'futuro-reserva-emergencia',
    track: 'futuro',
    title: 'Reserva de emergência: o que é e como começar do zero',
    subtitle: 'Segurança básica para respirar melhor.',
    readTimeMinutes: 4,
    icon: 'shield',
    accent: 'income',
    sections: [
      {
        heading: 'O que é a reserva',
        body:
          'É um valor guardado para imprevistos: saúde, trabalho, casa. Ela dá calma.',
      },
      {
        heading: 'Quanto é suficiente',
        body:
          'Comece pequeno. O importante é existir.',
        bullets: ['Primeira meta: R$ 300 a R$ 500', 'Depois: 1 salário', 'Mais adiante: 3 a 6 meses de gastos essenciais'],
      },
      {
        heading: 'Como começar do zero',
        body:
          'Separe um valor fixo todo mês, mesmo que seja R$ 20.',
      },
      {
        heading: 'Regra simples',
        body:
          'Quando entrar dinheiro extra, separe uma parte para a reserva.',
      },
      {
        heading: 'Ação rápida',
        body:
          'Defina uma meta pequena e coloque no seu planejamento.',
      },
    ],
    cta: { label: 'Planejar', action: 'planning' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'futuro-metas-habitos',
    track: 'futuro',
    title: 'Metas pequenas que viram hábitos (sem ansiedade)',
    subtitle: 'Pequenos passos com consistência.',
    readTimeMinutes: 3,
    icon: 'flag',
    accent: 'blue',
    sections: [
      {
        heading: 'Meta pequena e clara',
        body:
          'Uma meta pequena é mais fácil de manter. Ela não precisa ser perfeita.',
      },
      {
        heading: 'Ritual curto',
        body:
          'Crie um ritual de 5 minutos por semana para revisar seus números.',
      },
      {
        heading: 'Acompanhe sem cobrança',
        body:
          'Se não deu certo uma semana, tudo bem. Você retoma na próxima.',
      },
      {
        heading: 'Exemplo real',
        body:
          'Guardar R$ 30 por semana vira R$ 120 no mês. Em 6 meses, são R$ 720.',
      },
      {
        heading: 'Ação rápida',
        body:
          'Defina a sua pequena meta de hoje.',
      },
    ],
    cta: { label: 'Planejar', action: 'planning' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
  {
    id: 'futuro-gastar-melhor',
    track: 'futuro',
    title: 'Como gastar melhor sem parar de viver',
    subtitle: 'Equilíbrio entre prazer e calma financeira.',
    readTimeMinutes: 3,
    icon: 'emoji-objects',
    accent: 'indigo',
    sections: [
      {
        heading: 'Pergunta simples',
        body:
          'Antes de comprar, pergunte: isso melhora minha semana ou é só impulso do momento?',
      },
      {
        heading: 'Troque por custo-benefício',
        body:
          'Gastar melhor não é gastar menos sempre. É escolher o que entrega mais valor para você.',
      },
      {
        heading: 'Um sim e um não',
        body:
          'Escolha um gasto que você quer manter e outro que pode reduzir. Isso traz equilíbrio.',
      },
      {
        heading: 'Exemplo real',
        body:
          'Se você adora café na rua, mantenha isso. Mas corte pedidos por aplicativo 1 ou 2 vezes na semana.',
      },
      {
        heading: 'Ação rápida',
        body:
          'Use o modo decisão antes do próximo gasto por impulso.',
      },
    ],
    cta: { label: 'Usar modo decisão', action: 'decision' },
    disclaimer: 'Isso é educação financeira geral, não é recomendação de investimento.',
  },
];
