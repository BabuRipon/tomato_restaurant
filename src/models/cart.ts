import { Schema, Types, model, Document } from "mongoose";
import Restaurant from "../models/restaurant.js";

export interface IcartTypes extends Document{
    userId: Types.ObjectId,
    restaurantId: Types.ObjectId,
    itemId: Types.ObjectId,
    quantity: number,
    createdAt: Date,
    updatedAt: Date
}

const schema = new Schema<IcartTypes>({
    userId: {
        type: Types.ObjectId,
        required: true,
        index: true
    },
    restaurantId: {
        type: Types.ObjectId,
        ref: 'Restaurant',
        required: true,
        index: true
    },
    itemId: {
        type: Types.ObjectId,
        ref: 'MenuItem',
        required: true,
        index: true
    },
    quantity: {
        type: Number,
        default: 1,
        min: 1
    }
},{
    timestamps: true
})

schema.index({userId: 1, restaurantId: 1, itemId: 1},{unique: true});

export default model('Cart',schema);