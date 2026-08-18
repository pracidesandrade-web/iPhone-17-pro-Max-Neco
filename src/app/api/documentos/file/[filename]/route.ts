import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const STORAGE_DIR = path.join(process.cwd(), "storage", "documents");

export async function GET(req: NextRequest, { params }: { params: Promise<{ filename: string }> }) {
  const session = await auth();
  if (!session?.user) return new NextResponse("Não autorizado", { status: 401 });

  const { filename } = await params;
  const safeName = path.basename(filename);

  const doc = await prisma.document.findFirst({ where: { url: { endsWith: `/${safeName}` } } });
  if (!doc) return new NextResponse("Não encontrado", { status: 404 });

  try {
    const buffer = await readFile(path.join(STORAGE_DIR, safeName));
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": doc.mimeType ?? "application/octet-stream",
        "Content-Disposition": `inline; filename="${encodeURIComponent(doc.filename)}"`,
      },
    });
  } catch {
    return new NextResponse("Não encontrado", { status: 404 });
  }
}
