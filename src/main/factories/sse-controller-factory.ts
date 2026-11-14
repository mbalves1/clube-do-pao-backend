import { SSEController } from '../../infra/controllers/sse-controller';
import { PrismaBakeryPersonRepository } from '../../infra/repositories/prisma-bakery-person-repository';
import { PrismaDeliveryUserRepository } from '../../infra/repositories/prisma-delivery-user-repository';
import { PrismaUserRepository } from '../../infra/repositories/prisma-user-repository';

export function makeSSEController() {
	return new SSEController(
		new PrismaUserRepository(),
		new PrismaBakeryPersonRepository(),
		new PrismaDeliveryUserRepository(),
	);
}
