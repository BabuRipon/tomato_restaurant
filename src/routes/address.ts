import express  from 'express';
import { addAddress, deleteAddress, getMyAddress } from '../controllers/address.js';
import { isAuth } from '../middlewares/isAuth.js';
const route = express.Router();

route.post('/new', isAuth, addAddress);
route.post('/:id', isAuth, deleteAddress);
route.get('/all', isAuth, getMyAddress);

export default route;
