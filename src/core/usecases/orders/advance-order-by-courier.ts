import { ForbiddenError } from '../../errors/ForbiddenError';
import { NotFoundError } from '../../errors/NotFoundError';
import { Order } from '../../entities/orders';
import { DeliveryUserRepository } from '../../ports/delivery-user-repository';
import { OrderStatusPatch, OrdersRepository } from '../../ports/orders-repository';
import { UserRepository } from '../../ports/user-repository';
import { assertOrderTransition } from './order-status-transitions';

export type CourierTargetStatus = 'PICKED_UP' | 'DELIVERED';

/**
 * Courier advances an order they claimed: ACCEPTED→PICKED_UP (collected at
 * the bakery) and PICKED_UP→DELIVERED (handed to the customer). Writes only
 * `Order` — never `subscription` (ADR-001/ADR-003). The courier is always the
 * authenticated caller; there is no `deliveryId` input.
 */
export class AdvanceOrderByCourierUseCase {
	constructor(
		private ordersRepository: OrdersRepository,
		private deliveryUserRepository: DeliveryUserRepository,
		private userRepository: UserRepository,
	) {}

	async execute(
		callerSupabaseUserId: string,
		orderId: number,
		toStatus: CourierTargetStatus,
	): Promise<Order> {
		const user = await this.userRepository.findBySupabaseUserId(
			callerSupabaseUserId,
		);
		if (!user) {
			throw new NotFoundError('Entregador não encontrado');
		}

		const courier = await this.deliveryUserRepository.findByUserId(user.id);
		if (!courier) {
			throw new NotFoundError('Entregador não encontrado');
		}

		const order = await this.ordersRepository.findByIdWithItems(orderId);
		if (!order) {
			throw new NotFoundError('Pedido não encontrado');
		}

		if (order.deliveryPersonId !== courier.id) {
			throw new ForbiddenError('Você não tem permissão para esta ação');
		}

		assertOrderTransition(order.status, toStatus, 'courier', order.fulfillmentType);

		const now = new Date();
		const patch: OrderStatusPatch =
			toStatus === 'PICKED_UP' ? { pickedUpAt: now } : { deliveredAt: now };

		return this.ordersRepository.updateStatus(orderId, toStatus, patch);
	}
}
