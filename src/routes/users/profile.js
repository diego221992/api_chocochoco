import 'dotenv/config';
import express from 'express';
import usersModel from '../../models/usersModel.js';
import ecryptPassword from '../../helpers/encryptPassword.js';
import axios from 'axios';

const router = express.Router();

router.post('/get', async (req, res) => {
    try {

        const {
            username
        } = req.body;
        const user = await usersModel.findOne({ username: username.toLowerCase().replace(/\s+/g, "") });
        if (!user) {
            return res.status(404).json({
                status: false,
                msgStatus: "User not found"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "User profile fetched",
                data: user
            })
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching user profile",
            error: error.message
        })
    }
})

router.post('/update', async (req, res) => {
    try {

        const {
            username,
            name,
            lastName,
            email,
            idTelegram
        } = req.body;

        const updatedUser = await usersModel.findOneAndUpdate(
            { username: username.toLowerCase().replace(/\s+/g, "") },
            {
                name,
                lastName,
                email,
                idTelegram
            },
            { new: true }
        );
        if (!updatedUser) {
            return res.status(404).json({
                status: false,
                msgStatus: "User not found"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "User updated",
            })
        }

    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error update user"
        })

    }
})


export default router;