import express from 'express';
import { createOrder, fetchOrderForPayment } from '../controllers/order.js';
import { isAuth } from '../middlewares/isAuth.js';
const route = express.Router();

route.post('/new', isAuth, createOrder);
route.get('/payment/:id', fetchOrderForPayment);
export default route;