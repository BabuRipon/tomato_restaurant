import { AuthenticateRequest } from "../middlewares/isAuth.js";
import TryCatch from "../middlewares/TryCatch.js";
import {Types} from 'mongoose';
import Cart, { IcartTypes } from "../models/cart.js";

export const addToCart = TryCatch(async (req: AuthenticateRequest, res) => {
    if(!req.user){
        return res.status(401).json({
            message: 'please login'
        })
    }

    const userId = req.user._id;
    const {restaurantId, itemId} = req.body;

    if(!Types.ObjectId.isValid(restaurantId) || !Types.ObjectId.isValid(itemId)){
        return res.status(400).json({
            message: 'invalid restaurant and item id'
        })
    }

    const cartFromdifferentResturant = await Cart.findOne({
        userId,
        restaurantId:{$ne:restaurantId}
    })

    if(cartFromdifferentResturant){
        return res.status(400).json({
            message: 'You can order from only one restaurant at a time.Please clear your cart first to add item from this restaurant.'
        })
    }

    const cartItem = await Cart.findOneAndUpdate({
        userId,
        restaurantId,
        itemId
    },
    {
        $inc: {quantity: 1},
        $setOnInsert: {
            userId,
            restaurantId,
            itemId
        }
    },
    {new: true, upsert: true, setDefaultsOnInsert: true});

    res.status(201).json({
        message: 'item added to cart.',
        cart: cartItem
    })
})

export const fetchMyCart = TryCatch(async (req: AuthenticateRequest, res)=>{
    if(!req.user){
        return res.status(401).json({
            message: 'please login'
        })
    }

    const userId = req.user._id;

    const cartItems = await Cart.find({userId})
                                .populate('itemId')
                                .populate('restaurantId')
            
    let subTotal = 0;
    let cartLength = 0;

    for(let cartItem of cartItems){
        const item: any = cartItem.itemId;
        subTotal += item.price * cartItem.quantity;
        cartLength += cartItem.quantity;
    }

    res.status(200).json({
        success: true,
        subTotal,
        cartLength,
        cart: cartItems
    })
})

export const incrementCartItem = TryCatch(async (req:AuthenticateRequest, res) => {
    const userId = req.user?._id;
    const {itemId} = req.body;

    if(!userId || !itemId){
        return res.status(401).json({
            message: 'Invalid Request.'
        })
    }

    const cartItem = await Cart.findOneAndUpdate({userId, itemId},{
        $inc: {quantity: 1}
    },{
        new: true
    })

    if(!cartItem){
        return res.status(404).json({
            message: 'item not found.'
        })
    }

    res.status(201).json({
        message: 'quantity increased',
        cart: cartItem
    })
})

export const decrementCartItem = TryCatch(async (req:AuthenticateRequest, res) => {
    const userId = req.user?._id;
    const {itemId} = req.body;

    if(!userId || !itemId){
        return res.status(401).json({
            message: 'Invalid Request.'
        })
    }

    const cartItem = await Cart.findOne({userId, itemId})

    if(!cartItem){
        return res.status(404).json({
            message: 'item not found.'
        })
    }

    if(cartItem.quantity==1){
        await Cart.deleteOne({userId, itemId})
        return res.status(201).json({
            message: 'Item removed from cart.'
        })
    }

    cartItem.quantity = cartItem.quantity - 1;
    await cartItem.save();

    res.status(201).json({
        message: 'quantity decreased',
        cart: cartItem
    })
})

export const clearCart = TryCatch(async (req:AuthenticateRequest, res) => {
    const userId = req.user?._id;

    if(!userId){
        return res.status(401).json({
            message: 'Unauthorised'
        })
    }

    await Cart.deleteMany({userId});

    res.status(201).json({
        message: 'Cart Cleared Successfully.'
    })
})