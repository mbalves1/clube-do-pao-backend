# Arquitetura: Clean Architecture em 3 camadas

```
src/
├── core/          # Regras de negócio — sem dependência de framework ou banco
│   ├── entities/  # Tipos de domínio (User, Bakery, Order, etc.)
│   ├── ports/     # Interfaces de repositório (contratos)
│   ├── usecases/  # Casos de uso (uma pasta por recurso)
│   ├── errors/    # AppError e subclasses (NotFoundError, ConflictError, etc.)
│   └── mappers/   # Conversão entre entidade de domínio e dados externos
│
├── infra/         # Implementações externas
│   ├── controllers/    # Controladores Express (recebem req/res, chamam use cases)
│   ├── repositories/   # Implementações Prisma dos ports do core
│   ├── http/
│   │   ├── routes/     # Um arquivo de rotas por recurso
│   │   ├── routes.ts   # Agrega todas as rotas
│   │   ├── validators/ # Schemas Zod por recurso
│   │   └── swagger.ts
│   ├── mappers/        # Conversão de dados Prisma → entidade de domínio
│   ├── sse/            # SSEService (conexões ativas em memória)
│   └── database/       # prisma-client.ts (singleton com lazy init)
│
├── middlewares/
│   ├── auth.ts          # Valida JWT via Supabase, injeta req.user
│   └── validate-schema.ts
│
├── main/
│   ├── app.ts           # Configura Express, monta rotas via factories
│   ├── server.ts        # Conecta Prisma e sobe o servidor (não usado no Vercel)
│   └── factories/       # Wiring: instancia repositório → use case → controller
│
└── index.ts       # Entry point do Vercel — exporta o app Express
```

## Como adicionar um novo recurso

Siga sempre esta ordem (de dentro para fora):

1. **Entidade** — `src/core/entities/meuRecurso.ts`
2. **Port** — `src/core/ports/meu-recurso-repository.ts` (interface)
3. **Use cases** — `src/core/usecases/meuRecurso/` (um arquivo por operação)
4. **Repositório Prisma** — `src/infra/repositories/prisma-meu-recurso-repository.ts`
5. **Mapper** (se necessário) — `src/infra/mappers/prisma-meu-recurso-mapper.ts`
6. **Validadores Zod** — `src/infra/http/validators/meu-recurso-validator.ts`
7. **Controller** — `src/infra/controllers/meu-recurso-controller.ts`
8. **Rotas** — `src/infra/http/routes/meu-recurso-routes.ts`
9. **Factory** — `src/main/factories/meu-recurso-controller-factory.ts`
10. **Registrar** — adicionar em `src/infra/http/routes.ts` e `src/main/app.ts`
11. **Schema Prisma** — adicionar model em `prisma/schema.prisma` + `npx prisma migrate dev`

## Padrões obrigatórios

A dependência sempre flui de fora para dentro: **o core não importa nada de `infra/`** (verificado no CI por `npm run check:architecture`).

As regras detalhadas de cada camada ficam em `.claude/rules/` e são carregadas só quando se mexe nos arquivos correspondentes: `core.md`, `infra.md`, `main.md`, `middlewares.md` e `prisma.md`.

## Modelo de domínio

Entidades principais (`prisma/schema.prisma`):

- `User` — cliente (role `customer`)
- `Bakery` — padaria (role `company`)
- `DeliveryPerson` — entregador (role `delivery`)
- `Subscription` — **template** recorrente entre `User` e `Bakery`: dias da semana, frequência, janelas de atendimento/entrega, `fulfillmentType` padrão, `active`, e uma cesta via `SubscriptionItem[]`. As colunas legadas `serviceDate`/`status`/`deliveryPersonId` seguem no banco só para histórico/backfill — nenhum código novo escreve nelas (ver split abaixo).
- `Order` — **instância** por `serviceDate` e **fonte de verdade do pedido pontual** (ADR-001 de bakery-order-fulfillment): todo o ciclo de vida do pedido — feed do lojista, pool de entregadores, claim/release, avanço de status — lê e escreve `Order`, nunca `Subscription`. É gerado a partir de uma `Subscription` ativa por `POST /orders/generate` (idempotente: a unique `(subscriptionId, serviceDate)` impede duplicar). Carrega `bakeryId` denormalizado (ADR-002 de bakery-order-fulfillment — o feed filtra por ele sem join em `Subscription`), `fulfillmentType`, `deliveryPersonId` (entregador que reivindicou), uma cesta *snapshot* via `OrderItem[]` e um timestamp por etapa: `preparingAt`, `readyAt`, `acceptedAt`, `pickedUpAt`, `deliveredAt`, `canceledAt`.

  Máquina de estados `PENDING → PREPARING → READY → ACCEPTED → PICKED_UP → DELIVERED` (+ `CANCELED`), validada num único módulo puro com ator explícito — `src/core/usecases/orders/order-status-transitions.ts` (`assertOrderTransition`, ADR-003 de bakery-order-fulfillment). Uma transição legal só para o outro ator responde `403`; uma que não é legal para ninguém responde `409`.

  | Transição | Ator | Endpoint |
  |---|---|---|
  | `PENDING → PREPARING` | lojista (`company` dono da padaria) | `PATCH /orders/:id/status` |
  | `PREPARING → READY` | lojista | `PATCH /orders/:id/status` |
  | `PENDING`/`PREPARING`/`READY` → `CANCELED` | lojista (`READY` só se ainda não reivindicado) | `PATCH /orders/:id/status` |
  | `READY → PICKED_UP` (só `PICKUP`) | lojista — confirma a retirada pelo cliente | `PATCH /orders/:id/status` |
  | `READY → ACCEPTED` (claim, só `DELIVERY`) | entregador | `POST /orders/:id/accept` |
  | `ACCEPTED → READY` (release) | entregador dono do claim | `POST /orders/:id/release` |
  | `ACCEPTED → PICKED_UP` | entregador dono do claim | `PATCH /orders/:id/delivery-status` |
  | `PICKED_UP → DELIVERED` | entregador dono do claim | `PATCH /orders/:id/delivery-status` |

  Pool de entregadores (`GET /orders/available`): `Order` com `status = READY`, `fulfillmentType = DELIVERY`, sem `deliveryPersonId` e `serviceDate` entre hoje e +2 dias — o `READY` do lojista é o gate de entrada no pool (ADR-004 de bakery-order-fulfillment). Toda leitura de `Order` traz a janela de entrega (`deliveryStartAt`/`deliveryEndAt`), lida ao vivo da `Subscription` — não é snapshot. Feed do lojista (`GET /orders/bakery?status=A,B&date=YYYY-MM-DD`): `Order[]` com itens da padaria do chamador, para o dia informado (padrão: hoje, UTC). Eventos SSE segmentados por `sseService.emitTo`: `order-ready` (lojista marcou `READY` num pedido `DELIVERY`) e `order-available` (`release`) só para clientes `delivery`; `order-status-updated` para a padaria do pedido e o entregador dono do claim.
- `SubscriptionItem` — linha da cesta do **template**: `itemId` + `quantity`, referência viva ao `Item` (segue as edições do catálogo).
- `OrderItem` — linha da cesta **snapshot** de um `Order`: `nameSnapshot`/`priceCentsSnapshot` copiados do `Item` no momento da geração e nunca mais atualizados, mesmo que o `Item` mude depois (ver ADR-002).
- `FavoriteBakery` — relação N:N entre `User` e `Bakery`
- `Item` — item à venda (nome, descrição opcional, `priceCents` em centavos, `available`), pertence a uma `Bakery`. CRUD restrito ao `company` dono: as rotas `/items` resolvem a `bakeryId` do chamador via `BakeryPerson` com `resolveOwnerBakeryId` (`src/core/usecases/shared/resolve-owner-bakery-id.ts`, o mesmo helper usado pelo feed e pelo avanço de status do lojista em `/orders`) e `update`/`delete` verificam que o item pertence a essa `bakeryId` antes de agir — não há endpoint público de listagem por padaria ainda.

### Split `Subscription` / `Order`

O schema Prisma reflete a separação template/instância descrita na [ADR-001](../.compozy/tasks/seller-order-fulfillment/adrs/adr-001.md): `Subscription` é o template recorrente; `Order` é a instância por `serviceDate`, com unique em `(subscriptionId, serviceDate)` garantindo geração idempotente.

**Geração:** `POST /orders/generate` (autenticado, sem guard de papel nesta fase) materializa um `Order` por template ativo cujo dia da semana/frequência bate com a data informada (padrão: hoje), copiando a cesta em `OrderItem[]` (ADR-002) e pulando templates que já têm `Order` para aquela data. É um gatilho explícito por escolha — geração agendada (cron) foi deliberadamente adiada para uma fase 2, depois que essa lógica rodar contra assinaturas reais por uma semana completa (ver [ADR-004](../.compozy/tasks/seller-order-fulfillment/adrs/adr-004.md)).

**Backfill one-off:** `prisma/scripts/backfill-orders.ts` (`npm run backfill:orders`) criou os `Order` das `Subscription` antigas. Já rodado em dev em 2026-09-12. Detalhes em `.claude/rules/prisma.md`.

Rationale completo, ADRs e o histórico task-a-task da migração: [`.compozy/tasks/seller-order-fulfillment/`](../.compozy/tasks/seller-order-fulfillment/).

## Autenticação e papéis (roles)

Não existe coluna `role` unificada no banco — o papel do usuário é **estrutural**: definido por em qual tabela o registro existe, não por um campo.

| Role (`app_metadata.role` no Supabase) | Tabela Prisma      |
|-----------------------------------------|--------------------|
| `customer`                              | `User`             |
| `company`                                | `Bakery`           |
| `delivery`                               | `DeliveryPerson`   |

- A role é definida na criação da credencial (`AuthGateway.createCredential`, implementado em `src/infra/gateways/supabase-auth-gateway.ts`) e fica salva **apenas** em `app_metadata.role` no Supabase Auth — não é persistida no Postgres.
- No login (`LoginUseCase.findProfile`, `src/core/usecases/auth/login.ts`), a role vinda da sessão Supabase decide em qual repositório buscar o perfil (`User`, `Bakery` ou `DeliveryPerson`).
- `authMiddleware` (`src/middlewares/auth.ts`) apenas valida o JWT e injeta `req.user` (objeto do Supabase, com `app_metadata`) — **não há guard de autorização por role** aplicado nas rotas hoje.
- `POST /api/users` (`CreateUserUseCase`) é o cadastro principal e único que cria credencial Supabase com senha, para os três roles: `customer`, `company` (cria também `Bakery` + `BakeryPerson`) e `delivery` (cria também `DeliveryPerson`). Não existe mais um `create-delivery.ts` separado — foi removido quando esse fluxo unificado em `CreateUserUseCase` foi implementado.
- `create-bakery.ts` (`POST /api/bakery`, autenticada) tem outro propósito: permite que um usuário **já logado** (com credencial Supabase existente) se vincule como dono de uma padaria nova, sem senha nova. Falha com `ConflictError` se o usuário já estiver vinculado a uma padaria ou se o CNPJ já existir.
