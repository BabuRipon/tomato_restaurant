import express from 'express';
import { createOrder, fetchOrderForPayment, fetchOrdersForRestaurant, updateOrderStatus, getMyOrders, fetchSingleOrder, assignRiderToOrder, getCurrentOrdersForRider, updateOrderStatusRider } from '../controllers/order.js';
import { isAuth, isSeller } from '../middlewares/isAuth.js';
const route = express.Router();

route.post('/new', isAuth, createOrder);
route.get('/payment/:id', fetchOrderForPayment);
route.get('/my', isAuth, getMyOrders);
route.get('/single/:id', isAuth, fetchSingleOrder);
route.get('/:restaurantId', isAuth, isSeller, fetchOrdersForRestaurant);
route.put('/:orderId', isAuth, isSeller, updateOrderStatus);
route.put('/assign/rider', assignRiderToOrder);
route.get('/current/rider',getCurrentOrdersForRider);
route.put('/update/status/rider', updateOrderStatusRider);


export default route;