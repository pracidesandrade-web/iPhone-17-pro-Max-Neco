import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { DocumentUploadForm } from "@/components/forms/document-upload-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function NovoDocumentoPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const transactions = await prisma.transaction.findMany({ orderBy: { date: "desc" }, take: 50, select: { id: true, description: true } });

  return (
    <div className="max-w-lg mx-auto space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-foreground text-lg font-semibold">Enviar documento</CardTitle>
        </CardHeader>
        <CardContent>
          <DocumentUploadForm transactions={transactions} />
        </CardContent>
      </Card>
    </div>
  );
}
