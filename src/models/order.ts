import {Schema, Document, Types, model} from 'mongoose';

interface IOrderTypes extends Document {
    userId: string,
    restaurantId: string,
    restaurantName: string,
    riderId ?: string | null,
    riderPhone: number | null,
    riderName: string|null,
    distance: number,
    riderAmount: number,
    items: {
        itemId: string,
        name: string,
        price: number,
        quantity: number
    }[],
    subtotal: number,
    deliveryFee: number,
    platformFee: number,
    totalAmount: number,
    addressId: string,
    deliveryAddress: {
        formattedAddress: string,
        mobile: number,
        latitude: number,
        longitude: number
    },
    status:
        |"placed"
        |"accepted"
        |"preparing"
        |"ready_for_ride"
        |"rider_assigned"
        |"picked_up"
        |"delivered"
        |"canceled"
    paymentMethod: "razorpay"|"stripe"
    paymentStatus: "pending"|"paid"|"failed"
    expiresAt: Date,
    createdAt: Date,
    updatedAt: Date
}

const orderSchema = new Schema<IOrderTypes>({
    userId: {
        type: String,
        required: true
    },
    restaurantId: {
        type: String,
        required: true
    },
    restaurantName: {
        type: String,
        required: true
    },
    riderId: {
        type: String,
        default: null
    },
    riderName: {
        type: String,
        default: null
    },
    riderPhone: {
        type: Number,
        default: null
    },
    riderAmount: {
        type: Number,
        required: true
    },
    distance: {
        type: Number,
        required: true
    },
    items: [{
        itemId: String,
        name: String,
        price: Number,
        quantity: Number
    }],
    subtotal: Number,
    deliveryFee: Number,
    platformFee: Number,
    totalAmount: Number,
    addressId: {
        type: String,
        required: true
    },
    deliveryAddress: {
        formattedAddress: {type: String, required: true},
        mobile: {type: Number, required: true},
        latitude: Number,
        longitude: Number
    },
    status: {
        type: String,
        enum: [
        "placed",
        "accepted",
        "preparing",
        "ready_for_ride",
        "rider_assigned",
        "picked_up",
        "delivered",
        "canceled"
        ],
        default: "placed"
    },
    paymentMethod: {
        type: String,
        enum: ["razorpay","stripe"],
        required: true
    },
    paymentStatus: {
        type: String,
        enum: ["pending","paid","failed"],
        default: 'pending'
    },
    expiresAt: {
        type: Date,
    },

},{
    timestamps: true
})

orderSchema.index({expiresAt:1},{expireAfterSeconds:0});

export default model('Order', orderSchema);