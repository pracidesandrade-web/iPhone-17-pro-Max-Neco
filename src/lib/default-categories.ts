export const DEFAULT_EXPENSE_CATEGORIES: { name: string; icon: string; children: string[] }[] = [
  { name: "Supermercado", icon: "shopping-cart", children: ["Mercado", "Feira", "Açougue"] },
  { name: "Moradia", icon: "home", children: ["Aluguel", "Condomínio", "IPTU", "Manutenção"] },
  { name: "Contas e Utilidades", icon: "zap", children: ["Água", "Luz", "Internet", "Telefone", "Gás"] },
  { name: "Transporte", icon: "car", children: ["Combustível", "Uber/Táxi", "Estacionamento", "Manutenção veicular", "Transporte público"] },
  { name: "Alimentação Fora", icon: "utensils", children: ["Restaurante", "Delivery", "Lanche", "Café"] },
  { name: "Saúde", icon: "heart-pulse", children: ["Farmácia", "Consultas", "Exames", "Plano de saúde"] },
  { name: "Educação", icon: "graduation-cap", children: ["Escola", "Faculdade", "Cursos", "Material escolar"] },
  { name: "Lazer", icon: "party-popper", children: ["Viagens", "Cinema", "Streaming", "Hobbies"] },
  { name: "Compras Pessoais", icon: "shopping-bag", children: ["Roupas", "Eletrônicos", "Presentes"] },
  { name: "Assinaturas", icon: "repeat", children: ["Streaming", "Academia", "Softwares"] },
  { name: "Cuidados Pessoais", icon: "sparkles", children: ["Salão/Barbearia", "Estética"] },
  { name: "Financeiro", icon: "landmark", children: ["Tarifas bancárias", "Juros", "Impostos", "Seguros"] },
  { name: "Empresa", icon: "briefcase", children: ["Funcionários", "Fornecedores", "Impostos PJ"] },
  { name: "Pets", icon: "paw-print", children: ["Veterinário", "Ração", "Pet shop"] },
  { name: "Outros", icon: "more-horizontal", children: [] },
];

export const DEFAULT_INCOME_CATEGORIES: { name: string; icon: string; children: string[] }[] = [
  { name: "Salário", icon: "wallet", children: [] },
  { name: "Pró-labore", icon: "briefcase", children: [] },
  { name: "Distribuição de Lucros", icon: "trending-up", children: [] },
  { name: "Aluguel Recebido", icon: "home", children: [] },
  { name: "Rendimentos e Dividendos", icon: "percent", children: [] },
  { name: "Vendas", icon: "shopping-bag", children: [] },
  { name: "Outras Receitas", icon: "plus-circle", children: [] },
];

export const CATEGORY_KEYWORDS: Record<string, string[]> = {
  Supermercado: ["mercado", "supermercado", "feira", "açougue", "hortifruti"],
  Transporte: ["gasolina", "combustível", "uber", "99", "taxi", "táxi", "estacionamento", "posto", "álcool", "etanol", "gnv"],
  "Alimentação Fora": ["restaurante", "lanche", "ifood", "delivery", "almoço", "jantar", "café", "padaria", "bar", "pizza", "hamburguer", "hambúrguer"],
  Moradia: ["condomínio", "condominio", "aluguel", "iptu"],
  "Contas e Utilidades": ["luz", "energia", "água", "agua", "internet", "telefone", "celular", "gás", "gas"],
  Saúde: ["farmácia", "farmacia", "remédio", "remedio", "médico", "medico", "consulta", "exame", "plano de saúde", "dentista"],
  Educação: ["escola", "faculdade", "curso", "mensalidade escolar", "material escolar"],
  Lazer: ["viagem", "cinema", "passeio", "show", "ingresso"],
  Assinaturas: ["netflix", "spotify", "amazon prime", "academia", "assinatura"],
  "Compras Pessoais": ["roupa", "tênis", "tenis", "sapato", "eletrônico", "eletronico", "presente"],
  Pets: ["veterinário", "veterinario", "ração", "racao", "petshop", "pet shop"],
  Empresa: ["funcionário", "funcionario", "fornecedor"],
};
