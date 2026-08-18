import { prisma } from "@/lib/prisma";
import { TransactionTable } from "@/components/dashboard/transaction-table";
import { Card, CardContent } from "@/components/ui/card";

function parseAmount(query: string): number | null {
  const match = query.match(/(\d+(?:[.,]\d+)?)/);
  if (!match) return null;
  return parseFloat(match[1].replace(",", "."));
}

const MONTHS_PT: Record<string, number> = {
  janeiro: 0, fevereiro: 1, março: 2, marco: 2, abril: 3, maio: 4, junho: 5,
  julho: 6, agosto: 7, setembro: 8, outubro: 9, novembro: 10, dezembro: 11,
};

export default async function BuscaPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();

  let transactions: any[] = [];

  if (query) {
    const normalized = query.toLowerCase();
    const monthEntry = Object.entries(MONTHS_PT).find(([name]) => normalized.includes(name));
    const amount = parseAmount(query);

    const where: any = { OR: [] };
    where.OR.push({ description: { contains: query, mode: "insensitive" } });
    where.OR.push({ establishment: { contains: query, mode: "insensitive" } });
    where.OR.push({ category: { name: { contains: query, mode: "insensitive" } } });
    where.OR.push({ account: { name: { contains: query, mode: "insensitive" } } });
    where.OR.push({ card: { name: { contains: query, mode: "insensitive" } } });

    if (amount !== null) {
      where.OR.push({ amount: { gte: amount - 0.01, lte: amount + 0.01 } });
    }

    if (monthEntry) {
      const now = new Date();
      const start = new Date(now.getFullYear(), monthEntry[1], 1);
      const end = new Date(now.getFullYear(), monthEntry[1] + 1, 0, 23, 59, 59);
      transactions = await prisma.transaction.findMany({
        where: { date: { gte: start, lte: end } },
        orderBy: { date: "desc" },
        take: 200,
        include: { category: true, user: true, account: true, card: true },
      });
    } else {
      transactions = await prisma.transaction.findMany({
        where,
        orderBy: { date: "desc" },
        take: 200,
        include: { category: true, user: true, account: true, card: true },
      });
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Resultados para &ldquo;{query}&rdquo;</h1>
        <p className="text-sm text-muted-foreground">{transactions.length} movimentações encontradas.</p>
      </div>
      <Card>
        <CardContent className="pt-5">
          <TransactionTable transactions={transactions} emptyMessage="Nenhum resultado encontrado." />
        </CardContent>
      </Card>
    </div>
  );
}
