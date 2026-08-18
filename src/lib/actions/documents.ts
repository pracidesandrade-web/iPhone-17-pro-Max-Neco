"use server";

import { revalidatePath } from "next/cache";
import { randomUUID } from "crypto";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";
import type { DocumentType } from "@prisma/client";

const STORAGE_DIR = path.join(process.cwd(), "storage", "documents");

async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new Error("Não autenticado");
  return session.user as any as { id: string };
}

export async function uploadDocument(formData: FormData) {
  const user = await requireUser();
  const file = formData.get("file") as File | null;
  if (!file || file.size === 0) throw new Error("Selecione um arquivo.");

  const type = (formData.get("type") as DocumentType) || "OUTRO";
  const transactionId = (formData.get("transactionId") as string) || null;

  await mkdir(STORAGE_DIR, { recursive: true });
  const id = randomUUID();
  const ext = path.extname(file.name) || "";
  const storedName = `${id}${ext}`;
  const bytes = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(STORAGE_DIR, storedName), bytes);

  const document = await prisma.document.create({
    data: {
      filename: file.name,
      url: `/api/documentos/file/${storedName}`,
      mimeType: file.type,
      sizeBytes: file.size,
      type,
      transactionId,
      uploadedById: user.id,
    },
  });

  await logAudit({ userId: user.id, channel: "WEB", action: "UPLOAD", entityType: "Document", entityId: document.id, after: { filename: file.name, type } });
  revalidatePath("/documentos");
  return document;
}

export async function deleteDocument(id: string) {
  const user = await requireUser();
  const doc = await prisma.document.findUnique({ where: { id } });
  if (!doc) return;
  await prisma.document.delete({ where: { id } });
  await logAudit({ userId: user.id, channel: "WEB", action: "DELETE", entityType: "Document", entityId: id, before: { filename: doc.filename } });
  revalidatePath("/documentos");
}
