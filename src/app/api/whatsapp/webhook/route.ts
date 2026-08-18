import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { processInboundMessage } from "@/lib/whatsapp/handler";
import { prisma } from "@/lib/prisma";

// Verificação do webhook exigida pela Meta ao configurar o endpoint.
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return new NextResponse(challenge ?? "", { status: 200 });
  }
  return new NextResponse("Forbidden", { status: 403 });
}

function isValidSignature(rawBody: string, signatureHeader: string | null): boolean {
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  if (!appSecret) return true; // ainda não configurado (fase de desenvolvimento com mock)
  if (!signatureHeader) return false;

  const expected = crypto.createHmac("sha256", appSecret).update(rawBody).digest("hex");
  const provided = signatureHeader.replace("sha256=", "");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(provided));
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-hub-signature-256");

  if (!isValidSignature(rawBody, signature)) {
    return new NextResponse("Invalid signature", { status: 401 });
  }

  let payload: any;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new NextResponse("Bad request", { status: 400 });
  }

  try {
    const entries = payload.entry ?? [];
    for (const entry of entries) {
      const changes = entry.changes ?? [];
      for (const change of changes) {
        const value = change.value ?? {};
        const messages = value.messages ?? [];

        for (const msg of messages) {
          const phone = `+${msg.from}`;
          const providerMessageId = msg.id as string;

          const existing = providerMessageId
            ? await prisma.whatsAppMessage.findUnique({ where: { providerMessageId } })
            : null;
          if (existing) continue; // idempotência: evita reprocessar reentregas do webhook

          if (msg.type === "text") {
            await processInboundMessage({ phone, text: msg.text.body, messageType: "TEXT", providerMessageId });
          } else if (msg.type === "audio") {
            await processInboundMessage({ phone, text: "", messageType: "AUDIO", mediaUrl: msg.audio?.id, providerMessageId });
          } else if (msg.type === "image") {
            await processInboundMessage({ phone, text: msg.image?.caption ?? "", messageType: "IMAGE", mediaUrl: msg.image?.id, providerMessageId });
          } else if (msg.type === "document") {
            await processInboundMessage({ phone, text: msg.document?.caption ?? "", messageType: "DOCUMENT", mediaUrl: msg.document?.id, providerMessageId });
          }
        }
      }
    }
  } catch (err) {
    console.error("[whatsapp:webhook] erro ao processar payload", err);
  }

  // A Meta exige resposta 200 rápida, mesmo que o processamento interno falhe parcialmente.
  return NextResponse.json({ received: true });
}
