# Financeiro Família

Plataforma privada de gestão financeira pessoal e familiar, com WhatsApp como uma das
principais interfaces de entrada de dados. Construída para uso pela família — não é um
produto multi-tenant.

## Stack

- **Frontend/Backend**: Next.js 16 (App Router, Server Components + Server Actions), React 19, TypeScript
- **Banco de dados**: PostgreSQL + Prisma ORM
- **Autenticação**: NextAuth v5 (Credentials + JWT), RBAC próprio via `UserPermission`
- **UI**: Tailwind CSS v4, componentes Radix UI, Recharts para gráficos
- **WhatsApp**: camada de abstração (`FinancialMessagingProvider`) com adapter mock (padrão)
  e adapter para a Meta Cloud API (oficial), trocável sem alterar o resto do sistema
- **PWA**: manifest + service worker (network-first) para instalar na tela inicial do iPhone

Nenhuma mudança de arquitetura foi feita em relação ao pedido original, exceto:
- **Prisma 6** em vez da v7 recém-lançada (a v7 exige `prisma.config.ts` com driver
  adapters, ainda instável para este caso de uso; a v6 é a versão estável recomendada).
- Persistência de arquivos usa disco local (`storage/documents`, fora de `public/`, servido
  por uma rota autenticada) em vez de um bucket externo — trocar por S3/R2/Blob é uma
  mudança isolada em `src/lib/actions/documents.ts` quando houver um provedor definido.

## Como rodar localmente

```bash
npm install
# configure DATABASE_URL, NEXTAUTH_SECRET etc. em .env (veja .env.example)
npx prisma migrate dev
npm run db:seed
npm run dev
```

O seed cria o administrador principal com o e-mail informado no pedido original e uma
senha temporária impressa no terminal (troque no primeiro acesso). Cônjuge e filho(a) são
criados inativos — ative-os em **Família** depois de definir telefone/e-mail/senha.

## Deploy na Vercel

O comando `build` (`package.json`) já roda `prisma migrate deploy` e o seed automaticamente
antes de compilar — a Vercel faz isso sozinha a cada deploy, sem precisar de nenhum passo manual
de banco de dados. O seed é seguro de rodar repetidamente: só cria a família na primeira vez
(quando o banco está vazio) e depois disso só garante que as categorias padrão existem.

Passos (feitos uma vez, direto no site da Vercel):

1. **vercel.com/new** → importe o repositório `pracidesandrade-web/iPhone-17-pro-Max-Neco`,
   branch `claude/financial-platform-whatsapp-qcwjeg`
2. Em **Environment Variables**, adicione `NEXTAUTH_SECRET` (qualquer string aleatória longa —
   gere uma com `openssl rand -base64 32`). Não é necessário definir `NEXTAUTH_URL`: o NextAuth
   já está configurado com `trustHost: true` e detecta o domínio da Vercel automaticamente.
3. Clique **Deploy**. Ele vai falhar na primeira tentativa porque ainda não existe banco —
   isso é esperado.
4. No projeto criado, vá em **Storage → Create Database → Postgres**. Isso cria o banco e
   já preenche a variável `DATABASE_URL` sozinho.
5. Vá em **Deployments** e clique **Redeploy**. Dessa vez as migrações rodam, a família e as
   categorias são criadas, e o site fica no ar.
6. Acesse a URL que a Vercel deu (ex: `https://iphone-17-pro-max-neco.vercel.app`) e entre com
   o e-mail cadastrado e a senha definida em `SEED_ADMIN_PASSWORD` (ou `TrocarSenha123!` se essa
   variável não foi definida) — troque a senha assim que entrar.

Nenhuma etapa de banco de dados precisa ser feita manualmente por linha de comando: tudo roda
dentro do processo de build da própria Vercel.

## Estado atual — o que já funciona de ponta a ponta

- Autenticação, RBAC por pessoa da família, auditoria de todas as alterações
- Dashboard (Início + Visão Geral) com gráficos reais (categoria, pessoa, evolução mensal,
  fluxo de caixa, patrimônio, cartões)
- Movimentações, Despesas, Receitas, Contas a pagar/receber, Parcelamentos, Assinaturas/recorrências
- Contas bancárias, Cartões (fatura atual/futura, limite usado/disponível)
- Caixa Futuro (7/15/30/60/90/180/365 dias) — sempre calculado do banco, nunca estimado por IA
- Orçamento com alertas 70/90/100%, Metas, Patrimônio (ativos/passivos), Investimentos, Dívidas
- Documentos (upload de comprovantes/boletos/recibos, servidos por rota autenticada)
- Relatórios diário/semanal/mensal/anual com comparação de períodos
- Assistente Financeiro Familiar (`/assistente`) — respostas sempre calculadas via Prisma,
  nunca "inventadas" por um modelo de linguagem
- **WhatsApp**: webhook (`/api/whatsapp/webhook`) pronto para a Meta Cloud API, parser de
  linguagem natural em português (entende os exemplos do pedido original: "gastei",
  "paguei", "recebi", "tenho que pagar", parcelas "em Nx", correções, exclusão do último
  lançamento, consultas de saldo/gasto), identificação por número autorizado, bloqueio e
  registro de tentativas de números desconhecidos, inbox **"Precisa de revisão"** para
  mensagens ambíguas
- PWA: instalável na tela inicial do iPhone, atalhos rápidos mobile

## O que está com adapter/mock temporário (por depender de você)

Nada travou o desenvolvimento — seguindo a instrução de usar mocks/adapters temporários,
o sistema funciona 100% de ponta a ponta hoje através de um **simulador de WhatsApp** em
`/whatsapp` (mesma lógica de interpretação, gravação no banco e resposta que será usada
com o número real).

Para ativar o número **+55 11 98922-6359** na API oficial (Meta Cloud API / WhatsApp
Business Platform), o que só você pode fazer:

1. Crie (ou use) uma conta em [developers.facebook.com](https://developers.facebook.com),
   crie um App tipo "Business" e adicione o produto **WhatsApp**.
2. No Meta Business Manager, associe o número +55 11 98922-6359 (ou um número de teste,
   para validar antes) à conta do WhatsApp Business Platform.
3. Gere um **token de acesso permanente** (System User token) e copie o **Phone Number ID**
   e o **WhatsApp Business Account ID**.
4. No painel do App, em WhatsApp → Configuration, cadastre o webhook:
   `https://SEU-DOMINIO/api/whatsapp/webhook`, com o **Verify Token** que você escolher.
5. Preencha no ambiente de produção: `WHATSAPP_PROVIDER=meta_cloud_api`,
   `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`,
   `WHATSAPP_VERIFY_TOKEN` (igual ao do passo 4) e `WHATSAPP_APP_SECRET` (para validar a
   assinatura das requisições).
6. Cadastre os números da sua esposa e do seu filho em **Família → editar pessoa** e depois
   autorize os números em **WhatsApp → Números**.

Nenhum código precisa mudar para isso — a troca de `mock` para `meta_cloud_api` é só
variável de ambiente (`src/lib/whatsapp/provider.ts`).

Transcrição de áudio e leitura de comprovantes/fotos (OCR) têm a arquitetura pronta
(`WhatsAppMessage.messageType` já cobre AUDIO/IMAGE/DOCUMENT, cai automaticamente no
inbox de revisão) mas ainda não têm um provedor de IA configurado — quando você definir
`ANTHROPIC_API_KEY` e implementar a chamada em `src/lib/whatsapp/handler.ts`, essas
mensagens passam a ser interpretadas automaticamente em vez de cair em revisão manual.

## Segurança e privacidade

- Senhas com hash bcrypt; sessão via JWT assinado (`NEXTAUTH_SECRET`)
- Nenhuma credencial no repositório — tudo via variáveis de ambiente (`.env`, ignorado pelo git)
- Todas as rotas do painel exigem sessão (middleware); só números de WhatsApp autorizados
  interagem com o assistente — os demais são bloqueados e a tentativa é registrada
  (`WhatsAppNumber`, `WhatsAppMessage.status = BLOCKED`)
- Assinatura de webhook validada via HMAC (`WHATSAPP_APP_SECRET`) quando configurado
- Documentos enviados ficam fora de `public/` e só são servidos a usuários autenticados
- Toda alteração relevante (criar, editar, excluir, autorizar número, mudar permissão)
  gera um `AuditLog` com usuário, canal, ação e valores antes/depois — nada some sem rastro

## Próximos passos sugeridos

- Conectar a Meta Cloud API (passos acima) e testar com seu WhatsApp real
- Cadastrar contas bancárias e cartões reais em vez dos exemplos de teste
- Definir orçamentos por categoria para ativar os alertas de 70/90/100%
- Avaliar Open Finance para importar extratos automaticamente (a camada
  `Financial Data Providers` já está prevista no modelo de dados — `Account`/`Transaction`
  têm campos suficientes para acomodar um adapter futuro sem migração destrutiva)
