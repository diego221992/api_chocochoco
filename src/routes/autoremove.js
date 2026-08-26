import 'dotenv/config';
import express from 'express';
import autoremovesModel from '../models/autoremovesModel.js';
import axios from 'axios';

const router = express.Router();

router.post('/list', async (req, res) => {
    try {
        const { username } = req.body;
        // Ordenamos por _id de forma descendente (-1)
        const data = await autoremovesModel.find({username}).sort({ _id: -1 });

        return res.status(200).json({
            status: true,
            msgStatus: "Autoremove list fetched successfully",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching autoremove list",
            error: error.message
        });
    }
});
router.post('/delete', async (req, res) => {

    try {
        const { id, username } = req.body;
        const deleted = await autoremovesModel.findOneAndDelete({
            _id: id,
            username: username
        });

        if (!deleted) {
            return res.status(404).json({
                status: false,
                msgStatus: "Autoremove not found"
            });
        }
        return res.status(200).json({
            status: true,
            msgStatus: "Autoremove deleted successfully"
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error deleting autoremove",
            error: error.message
        });
    }
})

router.post('/remove', async (req, res) => {

    try {
        const { appleID, password, username } = req.body;
        const response = await axios.post(process.env.URL_AUTOREMOVE, {
            // CUERPO DE LA PETICIÓN (BODY)
            email: appleID,
            password: password,
            token_access: '2a10d5NzySaU_enable'
        }, {
            // CONFIGURACIÓN (HEADERS)
            headers: {
                'Content-Type': 'application/json'
            }
        });

        const autoremove = new autoremovesModel({
            appleID: appleID,
            password: password,
            username: username,
            registrationDate: new Date(),
            response: response.data.message // Guardamos el HTML ya cocinado
        });

        const savedAutoremove = await autoremove.save();
        if (!savedAutoremove) {
            return res.status(500).json({
                status: false,
                msgStatus: "Error saving autoremove"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "Autoremove received",
                message: response.data.message
            });
        }

    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error processing autoremove",
            error: error.message
        });
    }


});

export default router;