import { Router } from 'express';
import { AuthController } from '../controllers/auth-controller';
import { BakeryController } from '../controllers/bakery-controller';
import { UserController } from '../controllers/user-controller';
import { makeAuthRoutes } from './routes/auth-routes';
import { makeBakeryRoutes } from './routes/bakery-routes';
import { makeUserRoutes } from './routes/user-routes';
import { makeSubscribeRoutes } from './routes/subscribe-routes';

import { SubscribeController } from '../controllers/subscribe-controller';
import { OrdersController } from '../controllers/orders-controller';
import { makeOrdersRoutes } from './routes/orders-routes';
import { makeSSERoutes } from './routes/sse-routes';
import { ItemController } from '../controllers/item-controller';
import { makeItemRoutes } from './routes/item-routes';
import { SSEController } from '../controllers/sse-controller';

type MakeRoutesParams = {
	userController: UserController;
	bakeryController: BakeryController;
	subscribeController: SubscribeController;
	ordersController: OrdersController;
	authController: AuthController;
	itemController: ItemController;
	sseController: SSEController;
};

export function makeRoutes({
	userController,
	bakeryController,
	subscribeController,
	ordersController,
	authController,
	itemController,
	sseController,
}: MakeRoutesParams) {
	const router = Router();

	router.use(makeUserRoutes(userController));
	router.use(makeBakeryRoutes(bakeryController));
	router.use(makeSubscribeRoutes(subscribeController));
	router.use(makeOrdersRoutes(ordersController));
	router.use(makeItemRoutes(itemController));
	router.use(makeSSERoutes(sseController));
	router.use(makeAuthRoutes(authController));

	return router;
}
