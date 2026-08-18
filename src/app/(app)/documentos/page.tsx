import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { DocumentUploadDialog } from "@/components/forms/document-upload-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Icon } from "@/components/icon";
import { formatDate } from "@/lib/format";

const TYPE_LABEL: Record<string, string> = {
  COMPROVANTE: "Comprovante", BOLETO: "Boleto", RECIBO: "Recibo",
  CONTRATO: "Contrato", FATURA: "Fatura", EXTRATO: "Extrato", OUTRO: "Outro",
};

export default async function DocumentosPage() {
  const [documents, transactions] = await Promise.all([
    prisma.document.findMany({ orderBy: { createdAt: "desc" }, include: { uploadedBy: true, transaction: true } }),
    prisma.transaction.findMany({ orderBy: { date: "desc" }, take: 50, select: { id: true, description: true } }),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Documentos</h1>
          <p className="text-sm text-muted-foreground">Comprovantes, boletos, recibos, contratos e extratos organizados.</p>
        </div>
        <DocumentUploadDialog transactions={transactions} />
      </div>

      {documents.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-dashed border-border">
          <Icon name="folder" className="h-8 w-8 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">Nenhum documento enviado ainda.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((d) => (
            <Card key={d.id}>
              <CardContent className="pt-5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Icon name="file-text" className="h-4 w-4" />
                    </span>
                    <p className="text-sm font-medium truncate">{d.filename}</p>
                  </div>
                  <Badge variant="secondary">{TYPE_LABEL[d.type]}</Badge>
                </div>
                {d.transaction && <p className="text-xs text-muted-foreground">Relacionado: {d.transaction.description}</p>}
                <p className="text-xs text-muted-foreground">{d.uploadedBy.name} · {formatDate(d.createdAt)}</p>
                <Link href={d.url} target="_blank" className="inline-flex items-center gap-1 text-sm text-primary font-medium">
                  Abrir <Icon name="chevron-right" className="h-3.5 w-3.5" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
