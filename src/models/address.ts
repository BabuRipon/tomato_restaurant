import {Schema, Types, Document, model} from 'mongoose';

export interface IAddressTypes extends Document {
    userId: Types.ObjectId,
    mobile: number,
    formattedAddress: string,
    location: {
        type: 'Point',
        coordinates:[number, number]
    },
    createdAt: Date,
    updatedAt: Date
}

const schema = new Schema<IAddressTypes>({
    userId: {
        type: Types.ObjectId,
        required: true
    },
    mobile: {
        type: Number,
        required: true
    },
    formattedAddress: {
        type: String,
        required: true
    },
    location: {
        type: {
            type: String,
            enum: ['Point'],
            default: 'Point'
        },
        coordinates: {
            type: [Number],
            required: true
        }
    }
},{
    timestamps: true
})

schema.index({location: '2dsphere'})

export default model('Address', schema);