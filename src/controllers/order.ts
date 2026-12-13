import { AuthenticateRequest } from "../middlewares/isAuth.js";
import TryCatch from "../middlewares/TryCatch.js";
import Address from "../models/address.js";
import Cart, { IcartTypes } from "../models/cart.js";
import { IMenuItem } from "../models/menuItems.js";
import Restaurant, {IRestaurantTypes} from "../models/restaurant.js";
import Order from '../models/order.js';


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