import { AuthenticateRequest } from "../middlewares/isAuth.js";
import TryCatch from "../middlewares/TryCatch.js";
import Address from "../models/address.js";
import Cart, { IcartTypes } from "../models/cart.js";
import { IMenuItem } from "../models/menuItems.js";
import Restaurant, {IRestaurantTypes} from "../models/restaurant.js";
import Order from '../models/order.js';
import axios from 'axios';


export const createOrder = TryCatch(async (req: AuthenticateRequest, res)=>{
    const user = req.user;

    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const {paymentMethod, addressId} = req.body;
    if(!addressId){
        return res.status(400).json({
            message: 'address is required.'
        })
    }

    const address = await Address.findOne({
        _id: addressId,
        userId: user._id
    });

    if(!address){
        return res.status(404).json({
            message: 'Address not found.'
        })
    }

    const cartItems = await Cart.find({userId: user._id})
                                            .populate<{itemId:IMenuItem}>('itemId')
                                            .populate<{restaurantId: IRestaurantTypes}>('restaurantId');
    if(cartItems.length===0){
        return res.status(400).json({
            message: 'Cart is empty'
        })
    }

    const firstCartItem = cartItems[0];
    if(!firstCartItem || !firstCartItem.restaurantId){
        return res.status(400).json({
            message: 'Invalid Cart data'
        })
    }

    const restaurantId = firstCartItem.restaurantId._id;
    const restaurant = await Restaurant.findById(restaurantId);
    if(!restaurant){
        return res.status(404).json({
            message: 'No restaurant Found with this id.'
        })
    }
    if(!restaurant.isOpen){
        return res.status(400).json({
            message: 'Sorry this restaurant is closed for now.'
        })
    }

    let subtotal = 0;

    const orderItem = cartItems.map((cartItem)=>{
        const item = cartItem.itemId;
        subtotal += cartItem.quantity * item.price;
        return {
            itemId: item._id.toString(),
            name: item.name,
            price: item.price,
            quantity: cartItem.quantity
        }
    })
    // haversine algo to find distance using lat/long start here
    const toRad = (value: number): number => {
       return (value * Math.PI) / 180;
    };

    const getDistanceKm = (
        userLat: number,
        userLng: number,
        restaurantLat: number,
        restaurantLng: number
    ): number => {
        const lat1 = toRad(userLat);
        const lng1 = toRad(userLng);
        const lat2 = toRad(restaurantLat);
        const lng2 = toRad(restaurantLng);

        const dLat = lat2 - lat1;
        const dLng = lng2 - lng1;

        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1) * Math.cos(lat2) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);

        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        const R = 6371;
        const distance = R * c;
        return distance;
    }
    // haversine algo to find distance using lat/long ends here
    const distance = getDistanceKm(
        address.location.coordinates[1],
        address.location.coordinates[0],
        restaurant.autoLocation.coordinates[1],
        restaurant.autoLocation.coordinates[0],
    );

    const deliveryFee = subtotal<250 ? 40 : 0;
    const platformFee = 7;
    const totalAmount = subtotal+deliveryFee+platformFee;
    const expiresAt = new Date(Date.now()+15*60*1000);
    const riderAmount = Math.ceil(distance)*17;
    const [longitude, latitude] = address.location.coordinates;

    const order = await Order.create({
        userId: user._id.toString(),
        restaurantId: restaurantId.toString(),
        restaurantName: restaurant.name,
        items: orderItem,
        subtotal,
        deliveryFee,
        platformFee,
        totalAmount,
        addressId: address._id.toString(),
        deliveryAddress: {
            formattedAddress: address.formattedAddress,
            mobile: address.mobile,
            latitude,
            longitude
        },
        riderAmount,
        distance,
        status: 'placed',
        paymentMethod,
        paymentStatus: 'pending',
        expiresAt
    })

    await Cart.deleteMany({userId: user._id});
    res.status(201).json({
        message: 'order placed successfully',
        orderId: order._id,
        amount: totalAmount,
    })
})

export const fetchOrderForPayment = TryCatch(async (req, res) => {
    if(req.headers['x-internal-key']!==process.env.INTERNAL_SERVICE_KEY){
        return res.status(403).json({
            message: 'Forbidden'
        })
    }

    const id = req.params.id;

    const order = await Order.findById(id);
    if(!order){
        return res.status(404).json({
            message: 'Order not found.'
        })
    }
    if(order.paymentStatus !== 'pending'){
        return res.status(400).json({
            message: 'Order already paid.'
        })
    }

    res.status(200).json({
        orderId: order._id,
        amount: order.totalAmount,
        currency: 'INR'
    })
})

export const fetchOrdersForRestaurant = TryCatch(async (req:AuthenticateRequest, res) => {
    const user = req.user;
    const {restaurantId} = req.params;

    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    if(!restaurantId){
        return res.status(404).json({
            message: 'restaurantId is required.'
        })
    }

    const limit = req.query.limit ? Number(req.query.limit) : 0;
    const orders = await Order.find({restaurantId, paymentStatus: 'paid'})
                               .sort({createdAt: -1})
                               .limit(limit)
                            
    res.status(200).json({
        success: true,
        count: orders.length,
        orders
    })
});

const ALLOWDED_STATUSES = ['accepted', 'preparing', 'ready_for_ride'] as const;

export const updateOrderStatus = TryCatch(async (req:AuthenticateRequest, res) => {
    const user = req.user;
    const {orderId} = req.params;
    const {status} = req.body;
    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }
    if(!ALLOWDED_STATUSES.includes(status)){
        return res.status(400).json({
            message: 'invalid order status.'
        })
    }

    if(!orderId){
        return res.status(404).json({
            message: 'orderId is required.'
        })
    }

    const order = await Order.findOne({_id:orderId});

    if(!order){
        return res.status(404).json({
            message: `No order found with this id`
        })
    }

    if(order.paymentStatus!=='paid'){
        return res.status(400).json({
            message: 'Order is not paid.'
        })
    }

    const restaurant = await Restaurant.findOne({
        _id: order.restaurantId
    })

    if(!restaurant){
        return res.status(404).json({
            message: 'No restaurant found for this order.'
        })
    }

    if(restaurant.ownerId !== user._id.toString()){
        return res.status(401).json({
            message: 'You are not allowed to update this order.'
        })
    }

    order.status=status;
    await order.save();

    await axios.post(`${process.env.REALTIME_SERVICE}/api/v1/internal/emit`,{
        event: 'order:update',
        room: `user:${order.userId}`,
        payload: {
            orderId: order._id,
            status: order.status
        }
    },{
        headers:{
            'x-internal-key': process.env.INTERNAL_SERVICE_KEY
        }
    })

    // rider assign here

    res.status(201).json({
        message: 'order status updated successfully.',
        order
    })
})

export const getMyOrders = TryCatch(async (req: AuthenticateRequest, res)=>{
    if(!req.user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const orders = await Order.find({
        userId: req.user._id.toString(),
        paymentStatus: 'paid'
    }).sort({createdAt: -1})

    res.status(200).json({orders});
})

export const fetchSingleOrder = TryCatch(async (req:AuthenticateRequest, res)=>{
    if(!req.user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const {id} = req.params;
    const order = await Order.findById(id);

    if(!order){
        return res.status(404).json({
            message: 'order not found.'
        })
    }

    if(order.userId !== req.user._id.toString()){
        return res.status(401).json({
            message: 'You are not allowed to view this order.'
        })
    }

    res.status(200).json(order);
})