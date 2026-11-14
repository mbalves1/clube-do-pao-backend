import { Router } from 'express';
import { SSEController } from '../../controllers/sse-controller';
import { authMiddleware } from '../../../middlewares/auth';

/**
 * @swagger
 * /api/events:
 *   get:
 *     tags:
 *       - SSE
 *     summary: Conectar ao stream de eventos
 *     description: >
 *       Abre uma conexão Server-Sent Events (SSE). Mantenha a conexão aberta para
 *       receber notificações em tempo real. O evento `order-status-updated` é emitido
 *       sempre que o status de um pedido é atualizado. A conexão é segmentada
 *       pelo papel do usuário (`app_metadata.role`), pela padaria do lojista
 *       (`company`) e pelo entregador (`delivery`): eventos de pool só chegam
 *       a entregadores e eventos de pedido só à padaria/entregador envolvidos.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stream SSE aberto com sucesso
 *         content:
 *           text/event-stream:
 *             schema:
 *               type: string
 *             example: |
 *               event: order-status-updated
 *               data: {"orderId":"123","deliveryId":"delivery_456","status":"PICKED_UP"}
 *       401:
 *         description: Não autorizado
 */
export function makeSSERoutes(sseController: SSEController) {
	const router = Router();

	router.get('/events', authMiddleware, (req, res) =>
		sseController.connect(req, res),
	);

	return router;
}
