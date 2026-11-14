import { Request, Response } from 'express';
import { formatBadRequest } from '../http/validators/format-validation-error';
import { listBakeryOrdersQuerySchema } from '../http/validators/order-validator';
import { ListOrdersUseCase } from '../../core/usecases/orders/list-orders';
import { AdvanceOrderByCourierUseCase } from '../../core/usecases/orders/advance-order-by-courier';
import { ListAvailableOrdersUseCase } from '../../core/usecases/orders/list-available-orders';
import { AcceptOrderUseCase } from '../../core/usecases/orders/accept-order';
import { ReleaseOrderUseCase } from '../../core/usecases/orders/release-order';
import { GenerateOrdersFromSubscriptionsUseCase } from '../../core/usecases/orders/generate-orders-from-subscriptions';
import { ListBakeryOrdersUseCase } from '../../core/usecases/orders/list-bakery-orders';
import { UpdateOrderStatusBySellerUseCase } from '../../core/usecases/orders/update-order-status-by-seller';
import { AppError } from '../../core/errors/AppError';
import { sseService } from '../sse/sse-service';

export class OrdersController {
	constructor(
		private listOrdersUseCase: ListOrdersUseCase,
		private advanceOrderByCourierUseCase: AdvanceOrderByCourierUseCase,
		private listAvailableOrdersUseCase: ListAvailableOrdersUseCase,
		private acceptOrderUseCase: AcceptOrderUseCase,
		private releaseOrderUseCase: ReleaseOrderUseCase,
		private generateOrdersFromSubscriptionsUseCase: GenerateOrdersFromSubscriptionsUseCase,
		private listBakeryOrdersUseCase: ListBakeryOrdersUseCase,
		private updateOrderStatusBySellerUseCase: UpdateOrderStatusBySellerUseCase,
	) {}

	async list(req: Request, res: Response): Promise<Response> {
		try {
			const orders = await this.listOrdersUseCase.execute();
			return res.status(200).json(orders);
		} catch (error) {
			return res
				.status(400)
				.json(formatBadRequest(error, 'Erro ao listar padarias'));
		}
	}

	async listAvailable(req: Request, res: Response): Promise<Response> {
		try {
			const orders = await this.listAvailableOrdersUseCase.execute();
			return res.status(200).json(orders);
		} catch (error) {
			if (error instanceof AppError) {
				return res.status(error.statusCode).json({
					error: error.message,
				});
			}
			console.error(error);
			return res.status(500).json({
				error: 'Erro interno do servidor',
			});
		}
	}

	async acceptOrder(req: Request, res: Response): Promise<Response> {
		try {
			await this.acceptOrderUseCase.execute(
				Number(req.params.id),
				req.user.id,
			);
			return res.status(200).json({ message: 'Pedido aceito com sucesso' });
		} catch (error) {
			if (error instanceof AppError) {
				return res.status(error.statusCode).json({
					error: error.message,
				});
			}
			console.error(error);
			return res.status(500).json({
				error: 'Erro interno do servidor',
			});
		}
	}

	async releaseOrder(req: Request, res: Response): Promise<Response> {
		try {
			const released = await this.releaseOrderUseCase.execute(
				Number(req.params.id),
				req.user.id,
			);
			sseService.emitTo(
				(m) => m.role === 'delivery',
				'order-available',
				released,
			);
			return res.status(200).json({ message: 'Pedido liberado com sucesso' });
		} catch (error) {
			if (error instanceof AppError) {
				return res.status(error.statusCode).json({
					error: error.message,
				});
			}
			console.error(error);
			return res.status(500).json({
				error: 'Erro interno do servidor',
			});
		}
	}

	async advanceByCourier(req: Request, res: Response): Promise<Response> {
		try {
			// The courier is always the caller; any `deliveryId` path segment
			// (legacy route until task_17) is ignored.
			const order = await this.advanceOrderByCourierUseCase.execute(
				req.user.id,
				Number(req.params.orderId),
				req.body.status,
			);
			sseService.emitTo(
				(m) =>
					m.bakeryId === order.bakeryId ||
					m.deliveryPersonId === order.deliveryPersonId,
				'order-status-updated',
				{
					orderId: order.id,
					bakeryId: order.bakeryId,
					deliveryPersonId: order.deliveryPersonId,
					status: order.status,
				},
			);
			return res.status(200).json(order);
		} catch (error) {
			if (error instanceof AppError) {
				return res.status(error.statusCode).json({
					error: error.message,
				});
			}
			console.error(error);
			return res.status(500).json({
				error: 'Erro interno do servidor',
			});
		}
	}

	async generateOrders(req: Request, res: Response): Promise<Response> {
		try {
			const result = await this.generateOrdersFromSubscriptionsUseCase.execute({
				date: req.body.date,
			});
			return res.status(200).json(result);
		} catch (error) {
			if (error instanceof AppError) {
				return res.status(error.statusCode).json({
					error: error.message,
				});
			}
			console.error(error);
			return res.status(500).json({
				error: 'Erro interno do servidor',
			});
		}
	}

	async listBakeryOrders(req: Request, res: Response): Promise<Response> {
		try {
			const result = listBakeryOrdersQuerySchema.safeParse(req.query);
			if (!result.success) {
				return res
					.status(400)
					.json(formatBadRequest(result.error, 'Filtros inválidos'));
			}

			// Adapter until task_15 reshapes the query schema (CSV status → [],
			// date → Date): single status → list, dd-mm-yyyy → UTC Date.
			const { status, date } = result.data;
			let serviceDate: Date | undefined;
			if (date) {
				const [day, month, year] = date.split('-').map(Number);
				serviceDate = new Date(Date.UTC(year, month - 1, day));
			}

			const orders = await this.listBakeryOrdersUseCase.execute(req.user.id, {
				status: status ? [status] : undefined,
				date: serviceDate,
			});
			return res.status(200).json(orders);
		} catch (error) {
			if (error instanceof AppError) {
				return res.status(error.statusCode).json({
					error: error.message,
				});
			}
			console.error(error);
			return res.status(500).json({
				error: 'Erro interno do servidor',
			});
		}
	}

	async updateStatusBySeller(req: Request, res: Response): Promise<Response> {
		try {
			const order = await this.updateOrderStatusBySellerUseCase.execute(
				req.user.id,
				Number(req.params.id),
				req.body.status,
			);
			sseService.emit('order-status-updated', {
				orderId: order.id,
				status: order.status,
			});
			// ADR-004: READY opens a DELIVERY order to the courier pool. Emitted
			// here, not in the use case, because core can't import infra/.
			if (order.status === 'READY' && order.fulfillmentType === 'DELIVERY') {
				sseService.emitTo((m) => m.role === 'delivery', 'order-ready', {
					orderId: order.id,
					bakeryId: order.bakeryId,
					serviceDate: order.serviceDate,
				});
			}
			return res.status(200).json(order);
		} catch (error) {
			if (error instanceof AppError) {
				return res.status(error.statusCode).json({
					error: error.message,
				});
			}
			console.error(error);
			return res.status(500).json({
				error: 'Erro interno do servidor',
			});
		}
	}
}
