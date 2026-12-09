import {getChannel} from './rabbitmq.js';
import Order from '../models/order.js';

export const startPaymentConsumer = async () => {
    let channel = getChannel();
    channel.consume(process.env.PAYMENT_QUEUE!, async (msg) => {
        if(!msg) return;
        try{
            const event = JSON.parse(msg.content.toString());
            if(event.type !== 'PAYMENT_SUCCESS'){
                channel.ack(msg);
                return;
            }
            const {orderId} = event.data;
            const order = await Order.findOneAndUpdate({
                _id: orderId,
                paymentStatus:{$ne:'paid'}
            },{
                $set: {
                    paymentStatus: 'paid',
                    status: 'placed'
                },
                $unset : {
                    expiresAt: true
                }
            },{new: true});

            if(!order){
                channel.ack(msg);
                return;
            }

            console.log('✅ Order placed: ',order._id);
            // todo: socket work 
            channel.ack(msg);
        }
        catch(error){
            console.log('❌ payment consumer error', error);
        }
    })
}