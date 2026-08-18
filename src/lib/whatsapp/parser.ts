import { CATEGORY_KEYWORDS } from "@/lib/default-categories";

export type ParsedIntent =
  | { kind: "CREATE_TRANSACTION"; data: ParsedTransaction }
  | { kind: "QUERY"; data: ParsedQuery }
  | { kind: "EDIT_LAST"; data: { newAmount?: number; matchDescription?: string; matchAmount?: number } }
  | { kind: "DELETE_LAST" }
  | { kind: "UNKNOWN"; rawText: string };

export type ParsedTransaction = {
  type: "EXPENSE" | "INCOME";
  amount: number | null;
  description: string;
  category: string | null;
  establishment: string | null;
  date: Date;
  dueDate: Date | null;
  status: "PAID" | "PENDING";
  paymentMethod: "CASH" | "DEBIT" | "CREDIT" | "PIX" | "BANK_TRANSFER" | "BOLETO" | "OTHER" | null;
  cardHint: string | null;
  installmentsCount: number | null;
  missingFields: string[];
};

export type ParsedQuery = {
  metric: "TOTAL_EXPENSE" | "TOTAL_EXPENSE_CATEGORY" | "FAMILY_MONTHLY" | "FUTURE_CASH" | "CATEGORY_HISTORY";
  category?: string;
  periodDays?: number;
  monthsBack?: number;
};

const CARD_KEYWORDS = [
  "nubank", "itaú", "itau", "bradesco", "santander", "caixa", "inter",
  "c6", "banco do brasil", "bb", "xp", "next", "picpay", "will", "porto",
  "neon", "original", "safra", "mercado pago",
];

function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

function extractAmount(text: string): number | null {
  const normalized = text.replace(/,/g, ".");

  const milMatch = normalized.match(/(\d+(?:\.\d+)?)\s*mil/i);
  if (milMatch) return parseFloat(milMatch[1]) * 1000;

  // R$ 1.234,56 ou 1.234,56 ou 350 ou 8500
  const currencyMatch = text.match(/r?\$?\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/i);
  if (currencyMatch) {
    const raw = currencyMatch[1].replace(/\./g, "").replace(",", ".");
    const value = parseFloat(raw);
    if (!isNaN(value) && value > 0) return value;
  }
  return null;
}

function extractDate(text: string): { date: Date; explicit: boolean } {
  const normalized = normalize(text);
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  if (normalized.includes("hoje")) return { date: today, explicit: true };
  if (normalized.includes("ontem")) {
    const d = new Date(today);
    d.setDate(d.getDate() - 1);
    return { date: d, explicit: true };
  }
  if (normalized.includes("anteontem")) {
    const d = new Date(today);
    d.setDate(d.getDate() - 2);
    return { date: d, explicit: true };
  }

  const explicitDate = text.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (explicitDate) {
    const day = parseInt(explicitDate[1], 10);
    const month = parseInt(explicitDate[2], 10) - 1;
    const year = explicitDate[3] ? (explicitDate[3].length === 2 ? 2000 + parseInt(explicitDate[3], 10) : parseInt(explicitDate[3], 10)) : today.getFullYear();
    return { date: new Date(year, month, day, 12), explicit: true };
  }

  const diaMatch = normalized.match(/dia\s+(\d{1,2})/);
  if (diaMatch) {
    const day = parseInt(diaMatch[1], 10);
    const d = new Date(today.getFullYear(), today.getMonth(), day, 12);
    if (d < today) d.setMonth(d.getMonth() + 1);
    return { date: d, explicit: true };
  }

  return { date: today, explicit: false };
}

function extractCategory(text: string): string | null {
  const normalized = normalize(text);
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    for (const kw of keywords) {
      if (normalized.includes(normalize(kw))) return category;
    }
  }
  return null;
}

function extractCardHint(text: string): string | null {
  const normalized = normalize(text);
  for (const kw of CARD_KEYWORDS) {
    if (normalized.includes(normalize(kw))) return kw;
  }
  return null;
}

function extractPaymentMethod(text: string): ParsedTransaction["paymentMethod"] {
  const normalized = normalize(text);
  if (normalized.includes("pix")) return "PIX";
  if (normalized.includes("boleto")) return "BOLETO";
  if (normalized.includes("cartao") || normalized.includes("credito")) return "CREDIT";
  if (normalized.includes("debito")) return "DEBIT";
  if (normalized.includes("dinheiro") || normalized.includes("especie")) return "CASH";
  if (normalized.includes("transferencia") || normalized.includes("ted") || normalized.includes("doc")) return "BANK_TRANSFER";
  return null;
}

function extractInstallments(text: string): number | null {
  const match = normalize(text).match(/em\s+(\d{1,2})\s*(?:x|vezes|parcelas)/);
  if (match) return parseInt(match[1], 10);
  return null;
}

function extractEstablishment(text: string): string | null {
  const match = text.match(/\bno\s+([A-ZÀ-Ú][\wÀ-ſ]+(?:\s+[A-ZÀ-Ú][\wÀ-ſ]+)*)/);
  if (match) return match[1];
  return null;
}

function buildDescription(text: string, category: string | null): string {
  const cleaned = text
    .replace(/r?\$?\s*\d{1,3}(?:\.\d{3})*(?:,\d{2})?/gi, "")
    .replace(/\d+(?:,\d{2})?/g, "")
    .replace(/\b(gastei|paguei|comprei|recebi|coloca|coloque|lança|lance|registra|registre|de|do|da|no|na|em|reais|hoje|ontem)\b/gi, "")
    .trim()
    .replace(/\s{2,}/g, " ");

  if (cleaned.length > 2) return cleaned.slice(0, 120);
  return category ?? "Lançamento via WhatsApp";
}

export function parseMessage(text: string): ParsedIntent {
  const normalized = normalize(text);

  // Comandos de edição/exclusão
  if (/\b(apaga|apagar|exclui|excluir|deleta|deletar|remove|remover)\b.*\b(ultimo|última|ultima)\b/.test(normalized)) {
    return { kind: "DELETE_LAST" };
  }

  if (/\b(corrige|corrigir|muda|mudar|altera|alterar|atualiza|atualizar)\b/.test(normalized)) {
    const amounts = text.match(/r?\$?\s*(\d{1,3}(?:\.\d{3})*(?:,\d{2})?|\d+(?:,\d{2})?)/gi) ?? [];
    const parsedAmounts = amounts.map((a) => extractAmount(a)).filter((n): n is number => n !== null);
    return {
      kind: "EDIT_LAST",
      data: {
        matchAmount: parsedAmounts[0],
        newAmount: parsedAmounts[1] ?? parsedAmounts[0],
      },
    };
  }

  // Consultas
  if (/\bquanto\b/.test(normalized)) {
    if (/\b(15|30|60|90)\s*dias\b/.test(normalized) || normalized.includes("disponivel")) {
      const daysMatch = normalized.match(/(\d+)\s*dias/);
      return { kind: "QUERY", data: { metric: "FUTURE_CASH", periodDays: daysMatch ? parseInt(daysMatch[1], 10) : 30 } };
    }
    if (normalized.includes("familia") && (normalized.includes("gastando") || normalized.includes("gasta"))) {
      return { kind: "QUERY", data: { metric: "FAMILY_MONTHLY" } };
    }
    if (normalized.includes("ultimos") || normalized.includes("meses")) {
      const monthsMatch = normalized.match(/(\d+)\s*mes/);
      const category = extractCategory(text);
      return { kind: "QUERY", data: { metric: "CATEGORY_HISTORY", category: category ?? undefined, monthsBack: monthsMatch ? parseInt(monthsMatch[1], 10) : 3 } };
    }
    const category = extractCategory(text);
    if (category) {
      return { kind: "QUERY", data: { metric: "TOTAL_EXPENSE_CATEGORY", category } };
    }
    return { kind: "QUERY", data: { metric: "TOTAL_EXPENSE" } };
  }

  // Criação de lançamento
  const isIncome = /\b(recebi|caiu|entrou|ganhei)\b/.test(normalized);
  const isExpense = /\b(gastei|paguei|comprei|coloca|coloque|lanca|lance|registra|registre|gasto)\b/.test(normalized);
  const isFutureBill = /\b(tenho que pagar|preciso pagar|vence|vou pagar|a pagar)\b/.test(normalized);

  if (isIncome || isExpense || isFutureBill) {
    const amount = extractAmount(text);
    const { date } = extractDate(text);
    const category = extractCategory(text);
    const establishment = extractEstablishment(text);
    const paymentMethod = extractPaymentMethod(text);
    const cardHint = extractCardHint(text);
    const installmentsCount = extractInstallments(text);
    const description = buildDescription(text, category);

    const missingFields: string[] = [];
    if (amount === null) missingFields.push("amount");
    if (!category) missingFields.push("category");

    return {
      kind: "CREATE_TRANSACTION",
      data: {
        type: isIncome ? "INCOME" : "EXPENSE",
        amount,
        description,
        category,
        establishment,
        date,
        dueDate: isFutureBill ? date : null,
        status: isFutureBill ? "PENDING" : "PAID",
        paymentMethod,
        cardHint,
        installmentsCount,
        missingFields,
      },
    };
  }

  return { kind: "UNKNOWN", rawText: text };
}
