import { Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { BakeryPersonRepository } from '../../core/ports/bakery-person-repository';
import { DeliveryUserRepository } from '../../core/ports/delivery-user-repository';
import { UserRepository } from '../../core/ports/user-repository';
import { resolveOwnerBakeryId } from '../../core/usecases/shared/resolve-owner-bakery-id';
import { ClientMeta, sseService } from '../sse/sse-service';

export class SSEController {
	constructor(
		private userRepository: UserRepository,
		private bakeryPersonRepository: BakeryPersonRepository,
		private deliveryUserRepository: DeliveryUserRepository,
	) {}

	async connect(req: Request, res: Response): Promise<void> {
		const meta = await this.resolveMeta(req);

		// O cliente pode ter desconectado enquanto o lookup rodava.
		if (res.closed) {
			return;
		}

		sseService.addClient(randomUUID(), res, meta);
	}

	/**
	 * Monta os metadados da conexão a partir de `req.user`. Falha de lookup
	 * não derruba a conexão: o campo correspondente só fica de fora.
	 */
	private async resolveMeta(req: Request): Promise<ClientMeta> {
		const supabaseUserId = req.user.id;
		const role =
			typeof req.user.app_metadata?.role === 'string'
				? req.user.app_metadata.role
				: undefined;
		const meta: ClientMeta = { role };

		try {
			if (role === 'company') {
				meta.bakeryId = await resolveOwnerBakeryId(
					supabaseUserId,
					this.userRepository,
					this.bakeryPersonRepository,
				);
			} else if (role === 'delivery') {
				const user =
					await this.userRepository.findBySupabaseUserId(supabaseUserId);
				const courier = user
					? await this.deliveryUserRepository.findByUserId(user.id)
					: null;
				if (courier) {
					meta.deliveryPersonId = courier.id;
				}
			}
		} catch (error) {
			console.warn('SSE: falha ao resolver metadados do cliente', error);
		}

		return meta;
	}
}
