import { NotFoundError } from '../../errors/NotFoundError';
import { Item } from '../../entities/item';
import { BakeryRepository } from '../../ports/bakery-repository';
import { ItemRepository } from '../../ports/item-repository';

// Catálogo público de uma padaria: só os itens disponíveis para venda.
export class ListBakeryItemsUseCase {
	constructor(
		private itemRepository: ItemRepository,
		private bakeryRepository: BakeryRepository,
	) {}

	async execute(bakeryId: string): Promise<Item[]> {
		const bakery = await this.bakeryRepository.findUnique(bakeryId);
		if (!bakery) {
			throw new NotFoundError('Padaria não encontrada');
		}

		const items = await this.itemRepository.findByBakeryId(bakeryId);
		return items.filter((item) => item.available);
	}
}
