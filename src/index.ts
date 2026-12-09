import express, {type Response, type Request, type NextFunction} from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
dotenv.config();

import { connectToDb } from './config/db.js';
import restaurantRoutes from './routes/restaurant.js';
import menuItemRoutes from './routes/menuItems.js';
import cartRoutes from './routes/cart.js';
import addressRoutes from './routes/address.js';
import orderRoutes from './routes/order.js';
import { connectToRabbitmq } from './config/rabbitmq.js';
import { startPaymentConsumer } from './config/consumer.payment.js';

const app = express();
await connectToRabbitmq();
startPaymentConsumer();

app.use(cors());
app.use(express.json());

app.use('/api/restaurant', restaurantRoutes);
app.use('/api/menuItem', menuItemRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/address', addressRoutes);
app.use('/api/order', orderRoutes);

const port = process.env.PORT || 5001;
app.listen(port, async () => {
    await connectToDb();
    console.log('Restaurant endpoint running on port: ',port);
})