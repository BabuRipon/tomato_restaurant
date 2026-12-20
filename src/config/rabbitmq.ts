import amqp from 'amqplib'

let channel:amqp.Channel;

export const connectToRabbitmq = async () => {
    const connection = await amqp.connect(process.env.RABBITMQ_URL!);
    channel = await connection.createChannel();

    channel.assertQueue(process.env.PAYMENT_QUEUE!,{
        durable: true
    });

    channel.assertQueue(process.env.ORDER_READY_QUEUE!,{
        durable: true
    });

    channel.assertQueue(process.env.RIDER_QUEUE!,{
        durable: true
    });
    
    console.log(`🐇 connected to rabbitmq (restaurant service)`);
}

export const getChannel = () => channel;