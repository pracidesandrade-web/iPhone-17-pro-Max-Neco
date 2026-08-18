/**
 * Camada de abstração do provedor de mensageria do WhatsApp.
 *
 * Objetivo: permitir trocar de provedor (Meta Cloud API oficial, outro BSP,
 * ou um mock local para desenvolvimento) sem reescrever o resto do sistema.
 * Todo o código de negócio (webhook, parser, ações) fala apenas com a
 * interface `FinancialMessagingProvider` abaixo.
 */

export type OutboundMessage = {
  to: string; // E.164
  text: string;
};

export interface FinancialMessagingProvider {
  readonly name: string;
  sendMessage(message: OutboundMessage): Promise<{ id: string }>;
  /** URL de mídia (áudio/imagem/documento) recebida -> baixa o conteúdo binário. */
  fetchMedia(mediaId: string): Promise<{ buffer: Buffer; mimeType: string } | null>;
}

class MockWhatsAppProvider implements FinancialMessagingProvider {
  readonly name = "mock";

  async sendMessage(message: OutboundMessage): Promise<{ id: string }> {
    // Em desenvolvimento, sem credenciais reais da Meta, apenas registramos.
    // Isso mantém o fluxo completo (webhook -> parser -> banco -> resposta)
    // funcionando de ponta a ponta antes da conta WhatsApp Business estar disponível.
    console.log(`[whatsapp:mock] -> ${message.to}: ${message.text}`);
    return { id: `mock_${Date.now()}` };
  }

  async fetchMedia(): Promise<null> {
    return null;
  }
}

class MetaCloudApiProvider implements FinancialMessagingProvider {
  readonly name = "meta_cloud_api";
  private phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  private accessToken = process.env.WHATSAPP_ACCESS_TOKEN!;
  private apiVersion = "v21.0";

  async sendMessage(message: OutboundMessage): Promise<{ id: string }> {
    const res = await fetch(`https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: message.to.replace("+", ""),
        type: "text",
        text: { body: message.text },
      }),
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Falha ao enviar mensagem WhatsApp: ${res.status} ${body}`);
    }
    const data = await res.json();
    return { id: data.messages?.[0]?.id ?? "unknown" };
  }

  async fetchMedia(mediaId: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
    const metaRes = await fetch(`https://graph.facebook.com/${this.apiVersion}/${mediaId}`, {
      headers: { Authorization: `Bearer ${this.accessToken}` },
    });
    if (!metaRes.ok) return null;
    const meta = await metaRes.json();
    const fileRes = await fetch(meta.url, { headers: { Authorization: `Bearer ${this.accessToken}` } });
    if (!fileRes.ok) return null;
    const buffer = Buffer.from(await fileRes.arrayBuffer());
    return { buffer, mimeType: meta.mime_type ?? "application/octet-stream" };
  }
}

let cachedProvider: FinancialMessagingProvider | null = null;

export function getWhatsAppProvider(): FinancialMessagingProvider {
  if (cachedProvider) return cachedProvider;

  const providerName = process.env.WHATSAPP_PROVIDER ?? "mock";
  if (providerName === "meta_cloud_api" && process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID) {
    cachedProvider = new MetaCloudApiProvider();
  } else {
    cachedProvider = new MockWhatsAppProvider();
  }
  return cachedProvider;
}
