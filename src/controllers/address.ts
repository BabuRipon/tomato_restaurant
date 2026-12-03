import { AuthenticateRequest } from "../middlewares/isAuth.js";
import TryCatch from "../middlewares/TryCatch.js";
import Address from "../models/address.js";

export const addAddress = TryCatch(async (req:AuthenticateRequest, res)=>{
    const user = req.user;
    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const {mobile, formattedAddress, longitude, latitude} = req.body;
    if(!mobile || !formattedAddress || longitude===undefined || latitude===undefined){
        return res.status(400).json({
            message: 'All input field needed.'
        })
    }

    const newAddress = await Address.create({
        userId: user._id,
        mobile,
        formattedAddress,
        location: {
            type: 'Point',
            coordinates: [Number(longitude), Number(latitude)]
        }
    })

    res.status(201).json({
        message: 'address saved successfully',
        address: newAddress
    })
})

export const deleteAddress = TryCatch(async (req: AuthenticateRequest, res) => {
    const user = req.user;
    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const {id} = req.params;

    if(!id){
        return res.status(40).json({
            message: 'id is required as params'
        })
    }

    const address = await Address.findOne({
        _id: id,
        userId: user._id
    })

    if(!address){
        return res.status(404).json({
            message: 'Address not found',
        })
    }

    await address.deleteOne();
    res.status(200).json({
        message: 'Address deleted.'
    })
})

export const getMyAddress = TryCatch(async (req:AuthenticateRequest, res) => {
    const user = req.user;
    if(!user){
        return res.status(401).json({
            message: 'Unauthorized'
        })
    }

    const addresses = await Address.find({
        userId: user._id
    }).sort({createdAt: -1})

    res.status(200).json(addresses) 
})