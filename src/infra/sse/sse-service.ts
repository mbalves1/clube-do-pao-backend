import { Response } from 'express';

export type ClientMeta = {
	role?: string;
	bakeryId?: string;
	deliveryPersonId?: string;
};

type SSEClient = {
	id: string;
	res: Response;
	meta: ClientMeta;
};

class SSEService {
	private clients: SSEClient[] = [];

	addClient(id: string, res: Response, meta: ClientMeta = {}) {
		res.setHeader('Content-Type', 'text/event-stream');
		res.setHeader('Cache-Control', 'no-cache');
		res.setHeader('Connection', 'keep-alive');
		res.flushHeaders();

		this.clients.push({ id, res, meta });

		res.on('close', () => {
			this.removeClient(id);
		});
	}

	removeClient(id: string) {
		this.clients = this.clients.filter((client) => client.id !== id);
	}

	/** Broadcast para todos os clientes conectados (retrocompat). */
	emit(event: string, data: unknown) {
		this.emitTo(() => true, event, data);
	}

	/** Envia só para os clientes cujo `meta` passa no filtro. */
	emitTo(filter: (meta: ClientMeta) => boolean, event: string, data: unknown) {
		const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
		this.clients
			.filter((client) => filter(client.meta))
			.forEach((client) => client.res.write(payload));
	}
}

export const sseService = new SSEService();
