import { prisma } from "@/lib/prisma";
import { CategoryDialog } from "@/components/forms/category-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";

export default async function CategoriasPage() {
  const categories = await prisma.category.findMany({
    where: { parentId: null },
    include: { children: { orderBy: { name: "asc" } } },
    orderBy: { name: "asc" },
  });

  const expense = categories.filter((c) => c.type === "EXPENSE");
  const income = categories.filter((c) => c.type === "INCOME");
  const allParents = categories.map((c) => ({ id: c.id, name: c.name, type: c.type }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Categorias</h1>
          <p className="text-sm text-muted-foreground">Organize despesas e receitas por categoria e subcategoria.</p>
        </div>
        <CategoryDialog parents={allParents} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold flex items-center gap-2"><Icon name="arrow-down-circle" className="h-4 w-4 text-danger" /> Despesas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {expense.map((c) => (
              <div key={c.id}>
                <p className="text-sm font-medium">{c.name}</p>
                {c.children.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {c.children.map((s) => (
                      <Badge key={s.id} variant="secondary">{s.name}</Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-foreground text-base font-semibold flex items-center gap-2"><Icon name="arrow-up-circle" className="h-4 w-4 text-success" /> Receitas</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {income.map((c) => (
              <div key={c.id}>
                <p className="text-sm font-medium">{c.name}</p>
                {c.children.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {c.children.map((s) => (
                      <Badge key={s.id} variant="secondary">{s.name}</Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
