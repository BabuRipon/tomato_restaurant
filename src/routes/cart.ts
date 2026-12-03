import express from 'express';
import { addToCart, clearCart, decrementCartItem, fetchMyCart, incrementCartItem } from '../controllers/cart.js';
import { isAuth } from '../middlewares/isAuth.js';

const route = express.Router();

route.post('/add', isAuth, addToCart);
route.get('/all', isAuth, fetchMyCart);
route.put('/inc', isAuth, incrementCartItem);
route.put('/dec', isAuth, decrementCartItem);
route.delete('/clear', isAuth, clearCart);


export default route;
