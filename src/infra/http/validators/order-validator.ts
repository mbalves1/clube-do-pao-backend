import { z } from 'zod';

const orderStatusEnum = z.enum([
	'PENDING',
	'PREPARING',
	'READY',
	'ACCEPTED',
	'PICKED_UP',
	'DELIVERED',
	'CANCELED',
]);

// Courier PATCH /orders/:orderId/:deliveryId — only the statuses a courier
// reaches through this route (claim/release have their own endpoints, see
// ADR-004). The courier is identified by the token, never by the body.
export const advanceOrderByCourierSchema = z.object({
	status: z.enum(['PICKED_UP', 'DELIVERED']),
});

// POST /orders/generate
export const generateOrdersSchema = z.object({
	date: z
		.string()
		.regex(/^\d{2}-\d{2}-\d{4}$/, 'Data deve estar no formato dd-mm-yyyy')
		.optional(),
});

// PATCH /orders/:id/status — seller-owned transitions (ADR-003). PICKED_UP is
// the seller's own pickup confirmation for PICKUP orders (READY→PICKED_UP).
export const updateOrderStatusBySellerSchema = z.object({
	status: z.enum(['PREPARING', 'READY', 'CANCELED', 'PICKED_UP']),
});

// GET /orders/bakery — parsed against req.query in the controller, not through
// the body-validation middleware. `?status=PENDING,PREPARING&date=2026-09-01`
// → `{ status: ['PENDING','PREPARING'], date: Date (UTC midnight) }`.
export const listBakeryOrdersQuerySchema = z.object({
	status: z
		.string()
		.transform((value) =>
			value
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean),
		)
		.pipe(z.array(orderStatusEnum).min(1, 'Informe ao menos um status'))
		.optional(),
	date: z
		.string()
		.regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato yyyy-mm-dd')
		// Round-trip check rejects calendar-invalid dates (e.g. 2026-02-30),
		// which `Date` would otherwise silently roll over.
		.refine((value) => {
			const date = new Date(`${value}T00:00:00.000Z`);
			return (
				!Number.isNaN(date.getTime()) &&
				date.toISOString().slice(0, 10) === value
			);
		}, 'Data inválida')
		.transform((value) => new Date(`${value}T00:00:00.000Z`))
		.optional(),
});
