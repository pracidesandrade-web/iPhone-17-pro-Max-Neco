export type NavItem = {
  label: string;
  href: string;
  icon: string;
};

export type NavSection = {
  title?: string;
  items: NavItem[];
};

export const NAV_SECTIONS: NavSection[] = [
  {
    items: [
      { label: "Início", href: "/", icon: "home" },
      { label: "Visão Geral", href: "/visao-geral", icon: "layout-dashboard" },
    ],
  },
  {
    title: "Movimentação",
    items: [
      { label: "Movimentações", href: "/movimentacoes", icon: "list" },
      { label: "Despesas", href: "/despesas", icon: "arrow-down-circle" },
      { label: "Receitas", href: "/receitas", icon: "arrow-up-circle" },
      { label: "Contas a pagar", href: "/contas-a-pagar", icon: "calendar-clock" },
      { label: "Contas a receber", href: "/contas-a-receber", icon: "calendar-check" },
      { label: "Parcelamentos", href: "/parcelamentos", icon: "layers" },
      { label: "Assinaturas", href: "/assinaturas", icon: "repeat" },
    ],
  },
  {
    title: "Contas & Cartões",
    items: [
      { label: "Contas", href: "/contas", icon: "landmark" },
      { label: "Cartões", href: "/cartoes", icon: "credit-card" },
      { label: "Categorias", href: "/categorias", icon: "tags" },
    ],
  },
  {
    title: "Planejamento",
    items: [
      { label: "Fluxo de Caixa", href: "/fluxo-de-caixa", icon: "trending-up" },
      { label: "Orçamento", href: "/orcamento", icon: "pie-chart" },
      { label: "Metas", href: "/metas", icon: "target" },
    ],
  },
  {
    title: "Patrimônio",
    items: [
      { label: "Patrimônio", href: "/patrimonio", icon: "building-2" },
      { label: "Investimentos", href: "/investimentos", icon: "line-chart" },
      { label: "Dívidas", href: "/dividas", icon: "alert-triangle" },
    ],
  },
  {
    title: "Família & Dados",
    items: [
      { label: "Família", href: "/familia", icon: "users" },
      { label: "Documentos", href: "/documentos", icon: "folder" },
      { label: "Relatórios", href: "/relatorios", icon: "bar-chart-3" },
    ],
  },
  {
    title: "Inteligência",
    items: [
      { label: "Inteligência Financeira", href: "/assistente", icon: "sparkles" },
      { label: "WhatsApp", href: "/whatsapp", icon: "message-circle" },
    ],
  },
  {
    items: [{ label: "Configurações", href: "/configuracoes", icon: "settings" }],
  },
];

export const MOBILE_QUICK_ACTIONS = [
  { label: "Despesa", href: "/movimentacoes/novo?tipo=EXPENSE", icon: "arrow-down-circle" },
  { label: "Receita", href: "/movimentacoes/novo?tipo=INCOME", icon: "arrow-up-circle" },
  { label: "Conta a pagar", href: "/contas-a-pagar/novo", icon: "calendar-clock" },
  { label: "Transferência", href: "/movimentacoes/novo?tipo=TRANSFER", icon: "arrow-left-right" },
  { label: "Documento", href: "/documentos/novo", icon: "folder" },
  { label: "Consultar IA", href: "/assistente", icon: "sparkles" },
];
