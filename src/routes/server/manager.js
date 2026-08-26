import 'dotenv/config';
import express from 'express';
import serverModel from '../../models/serverModel.js';
import axios from 'axios';

const router = express.Router();

router.post('/get', async (req, res) => {
    try {
        const user = await serverModel.findOne();
        if (!user) {
            return res.status(404).json({
                status: false,
                msgStatus: "server not found"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "server profile fetched",
                data: user
            })
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching server profile",
            error: error.message
        })
    }
})

router.post('/update', async (req, res) => {
    try {
        const {
            description,
            url,
            urlAutoremove,
            tokenTelegram,
            emailServer
        } = req.body;

        // Al usar un objeto vacío {}, MongoDB toma el primer registro que encuentre.
        // Si la colección está vacía, el 'upsert' creará el primero.
        const filter = {}; 

        const update = {
            description,
            url,
            urlAutoremove,
            tokenTelegram,
            emailServer
        };

        const updatedServer = await serverModel.findOneAndUpdate(
            filter, 
            update, 
            { 
                new: true,    
                upsert: true, // Crea el registro si la colección está vacía
                setDefaultsOnInsert: true 
            }
        );

        return res.status(200).json({
            status: true,
            msgStatus: "Server configuration saved",
            data: updatedServer
        });

    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error saving server configuration",
            error: error.message
        });
    }
});



export default router;