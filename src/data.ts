export type Question = {
  id: string;
  area: string;
  subject: string;
  topic: string;
  difficulty: "Fácil" | "Médio" | "Difícil";
  board: string;
  year: number;
  organization: string;
  role: string;
  kind: "Treino demonstrativo" | "Prova anterior";
  source: string | null;
  isRemote?: boolean;
  statement: string;
  options: string[];
  answer: number;
  explanation: string;
};

export const subjects = [
  "Português",
  "Informática",
  "Raciocínio Lógico",
  "Direito Constitucional",
  "Direito Administrativo",
  "Direito Penal",
  "Direito Processual Penal",
  "Atualidades",
];

export const demoQuestions: Question[] = [
  {
    id: "demo-001", area: "PF", subject: "Português", topic: "Interpretação de texto",
    difficulty: "Médio", board: "Banca demonstrativa", year: 2026,
    organization: "Base de demonstração", role: "Agente", kind: "Treino demonstrativo", source: null,
    statement: "Em uma questão de interpretação, a afirmação que melhor representa a ideia central de um parágrafo é aquela que:",
    options: [
      "Repete literalmente a primeira frase, independentemente do restante.",
      "Resume o sentido global do trecho sem acrescentar informação externa.",
      "Apresenta uma opinião pessoal do leitor.",
      "Substitui o argumento do autor por um exemplo não mencionado.",
      "Destaca apenas um detalhe secundário do texto."
    ],
    answer: 1,
    explanation: "A ideia central sintetiza o sentido do trecho. Uma boa paráfrase mantém as informações essenciais e não acrescenta conclusões que não aparecem no texto."
  },
  {
    id: "demo-002", area: "PF", subject: "Direito Constitucional", topic: "Direitos e garantias fundamentais",
    difficulty: "Médio", board: "Banca demonstrativa", year: 2026,
    organization: "Base de demonstração", role: "Agente", kind: "Treino demonstrativo", source: null,
    statement: "Sobre os direitos e garantias fundamentais, assinale a alternativa correta em termos gerais:",
    options: [
      "Todos os direitos fundamentais possuem caráter absoluto.",
      "A Constituição não admite restrições a direitos fundamentais.",
      "Direitos fundamentais podem exigir ponderação diante de colisões concretas.",
      "Somente brasileiros natos são titulares dos direitos individuais.",
      "Direitos fundamentais estão limitados ao artigo 5º."
    ],
    answer: 2,
    explanation: "Direitos fundamentais não são, em regra, absolutos. Em situações de colisão, a análise considera as circunstâncias e os parâmetros constitucionais. Confira sempre o texto constitucional atualizado."
  },
  {
    id: "demo-003", area: "PF", subject: "Informática", topic: "Segurança da informação",
    difficulty: "Fácil", board: "Banca demonstrativa", year: 2026,
    organization: "Base de demonstração", role: "Agente", kind: "Treino demonstrativo", source: null,
    statement: "Qual prática contribui diretamente para reduzir o risco de acesso indevido a uma conta?",
    options: [
      "Reutilizar a mesma senha em todos os serviços.",
      "Compartilhar códigos de autenticação com colegas.",
      "Ativar autenticação em dois fatores.",
      "Salvar a senha em um arquivo público.",
      "Desativar atualizações de segurança."
    ],
    answer: 2,
    explanation: "A autenticação em dois fatores acrescenta uma etapa de verificação além da senha, dificultando o acesso indevido mesmo quando uma credencial é comprometida."
  },
  {
    id: "demo-004", area: "PF", subject: "Raciocínio Lógico", topic: "Proposições",
    difficulty: "Médio", board: "Banca demonstrativa", year: 2026,
    organization: "Base de demonstração", role: "Agente", kind: "Treino demonstrativo", source: null,
    statement: "A negação lógica da proposição 'Todos os candidatos revisaram o conteúdo' é:",
    options: [
      "Nenhum candidato revisou o conteúdo.",
      "Todos os candidatos deixaram de revisar o conteúdo.",
      "Pelo menos um candidato não revisou o conteúdo.",
      "Alguns candidatos revisaram todo o conteúdo.",
      "A maioria dos candidatos não revisou o conteúdo."
    ],
    answer: 2,
    explanation: "A negação de uma afirmação universal ('todos') é existencial: basta existir pelo menos um elemento para o qual a propriedade não vale."
  },
  {
    id: "demo-005", area: "PRF", subject: "Direito Administrativo", topic: "Princípios da administração pública",
    difficulty: "Médio", board: "Banca demonstrativa", year: 2026,
    organization: "Base de demonstração", role: "Policial Rodoviário Federal", kind: "Treino demonstrativo", source: null,
    statement: "A atuação administrativa deve observar princípios constitucionais expressos. Entre eles está:",
    options: ["Pessoalidade", "Legalidade", "Sigilo absoluto", "Arbitrariedade", "Vitaliciedade"],
    answer: 1,
    explanation: "O caput do art. 37 da Constituição Federal prevê legalidade, impessoalidade, moralidade, publicidade e eficiência. Consulte sempre a redação oficial atualizada."
  },
  {
    id: "demo-006", area: "PC", subject: "Direito Penal", topic: "Aplicação da lei penal",
    difficulty: "Difícil", board: "Banca demonstrativa", year: 2026,
    organization: "Base de demonstração", role: "Agente", kind: "Treino demonstrativo", source: null,
    statement: "Em estudo introdutório sobre a lei penal no tempo, o princípio da irretroatividade admite exceção clássica quando:",
    options: [
      "A lei posterior cria tipo penal mais gravoso.",
      "A lei posterior deixa de considerar o fato criminoso.",
      "A autoridade administrativa prefere a lei antiga.",
      "O processo já possui sentença, em qualquer hipótese.",
      "A lei posterior aumenta a pena."
    ],
    answer: 1,
    explanation: "A lei penal posterior mais benéfica retroage, inclusive quando deixa de considerar o fato criminoso. Para aplicação em casos concretos, verifique o Código Penal e a jurisprudência atual."
  }
];

export const demoAlerts = [
  { id: "alert-1", title: "Acompanhe as publicações oficiais", organization: "Concursos policiais", role: "PF / PRF / Polícias Civis", status: "Monitoramento", date: "Atualização editorial", description: "Área demonstrativa. Nenhum edital ou inscrição é anunciado sem fonte oficial cadastrada.", source: null },
  { id: "alert-2", title: "Cadastre seu edital em PDF", organization: "Sua trilha de estudos", role: "Personalizado", status: "Ação recomendada", date: "Quando desejar", description: "Envie o documento para armazenamento. A análise automática ficará disponível após configurar a função de leitura.", source: null },
];

export const demoSubjectsProgress = [
  { name: "Português", value: 78, color: "blue" },
  { name: "Informática", value: 64, color: "yellow" },
  { name: "Direito Constitucional", value: 52, color: "blue" },
  { name: "Raciocínio Lógico", value: 43, color: "yellow" },
];

export const studyTips = [
  "Leia o comando até o fim: palavras como EXCETO e INCORRETA mudam o que a questão pede.",
  "Ao revisar um erro, registre por que a alternativa correta está certa — não apenas a letra.",
  "Faça revisões curtas e frequentes para recuperar o conteúdo antes que ele seja esquecido.",
];
