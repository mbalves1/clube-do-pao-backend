import { Order, OrderStatus } from '../../entities/orders';
import { BakeryPersonRepository } from '../../ports/bakery-person-repository';
import { OrdersRepository } from '../../ports/orders-repository';
import { UserRepository } from '../../ports/user-repository';
import { resolveOwnerBakeryId } from '../shared/resolve-owner-bakery-id';

export type ListBakeryOrdersFilter = {
	status?: OrderStatus[];
	date?: Date;
};

/**
 * Seller feed: orders of the caller's own bakery for one service day.
 * The bakeryId is always derived from the authenticated user — never taken
 * from the request — so a seller can't read another bakery's orders.
 *
 * Returns the bare `Order` entity (with its item snapshot). Enriching it with
 * subscription/customer data for the seller UI is a future step.
 */
export class ListBakeryOrdersUseCase {
	constructor(
		private ordersRepository: OrdersRepository,
		private userRepository: UserRepository,
		private bakeryPersonRepository: BakeryPersonRepository,
	) {}

	async execute(
		callerSupabaseUserId: string,
		filter: ListBakeryOrdersFilter = {},
	): Promise<Order[]> {
		const bakeryId = await resolveOwnerBakeryId(
			callerSupabaseUserId,
			this.userRepository,
			this.bakeryPersonRepository,
		);

		const day = filter.date ?? new Date();
		const from = new Date(day);
		from.setUTCHours(0, 0, 0, 0);
		const to = new Date(day);
		to.setUTCHours(23, 59, 59, 999);

		// Ordered by serviceDate asc by the repository.
		return this.ordersRepository.listByBakery(bakeryId, {
			status: filter.status?.length ? filter.status : undefined,
			serviceDateFrom: from,
			serviceDateTo: to,
		});
	}
}
