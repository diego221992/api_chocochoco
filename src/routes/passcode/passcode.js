import 'dotenv/config';
import express from 'express';
import passcodesModel from '../../models/passcodesModel.js';
import obtainedPasscodeModel from '../../models/obtainedPasscodeModel.js'
import twilioModel from '../../models/twilioModel.js';
import axios from 'axios';
import twilio from 'twilio';

const router = express.Router();
const { VoiceResponse } = twilio.twiml;

router.post('/list', async (req, res) => {
    try {
        // Extraemos el username del cuerpo de la petición
        const { username } = req.body;

        // Creamos un objeto de filtro. 
        // Si username existe, lo añadimos al filtro; si no, traerá todo.
        const filter = username ? { username } : {};

        // Buscamos con el filtro y ordenamos por _id descendente
        const data = await passcodesModel.find(filter).sort({ _id: -1 });

        return res.status(200).json({
            status: true,
            msgStatus: "Requirements list fetched successfully",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching requirements list",
            error: error.message
        });
    }
});


router.post('/add', async (req, res) => {
    try {
        const {
            customer,
            victimName,
            phone,
            device,
            username
        } = req.body;

        // Aquí ya puedes proceder a guardar el nuevo registro
        const newRequirement = new passcodesModel({
            customer,
            victimName,
            phone,
            device,
            status: false,
            createdAt: new Date(),
            username
        });

        const savedRequirement = await newRequirement.save();

        if (savedRequirement) {
            return res.status(200).json({
                status: true,
                msgStatus: "Requirement saved successfully",
                data: savedRequirement
            });
        } else {
            return res.status(400).json({
                status: false,
                msgStatus: "Error saving requirement"
            });
        }
    } catch (error) {
        console.error(error);
        return res.status(500).json({
            status: false,
            msgStatus: "Error add requuirement",
            error: error.message
        });
    }
});

router.post('/listObtained', async (req, res) => {
    try {
        const { phone, username } = req.body;

        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Username is required"
            });
        }

        if (!phone) {
            return res.status(400).json({
                status: false,
                msgStatus: "Phone code process is required"
            });
        }

        const data = await obtainedPasscodeModel.find({ phone, username }).sort({ _id: -1 });
        return res.status(200).json({
            status: true,
            msgStatus: "Requirements list fetched successfully",
            data
        });


    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching list",
            error: error.message
        });
    }
})


router.post('/deletePasscode', async (req, res) => {
    try {
        const { phone, username } = req.body;

        // Validamos que ambos campos estén presentes
        if (!phone || !username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Phone and Username are required for deletion"
            });
        }

        // Ejecutamos la eliminación en ambos modelos en paralelo
        // Se usa deleteMany por si existen múltiples registros con el mismo teléfono para ese usuario
        const [resPasscodes, resObtained] = await Promise.all([
            passcodesModel.deleteMany({ phone, username }),
            obtainedPasscodeModel.deleteMany({ phone, username })
        ]);

        // Verificamos si se eliminó algo en alguna de las dos colecciones
        if (resPasscodes.deletedCount === 0 && resObtained.deletedCount === 0) {
            return res.status(404).json({
                status: false,
                msgStatus: "No records found to delete with the provided criteria"
            });
        }

        return res.status(200).json({
            status: true,
            msgStatus: "Records deleted successfully",
            details: {
                deletedInPasscodes: resPasscodes.deletedCount,
                deletedInObtained: resObtained.deletedCount
            }
        });

    } catch (error) {
        console.error("Error deleting records:", error);
        return res.status(500).json({
            status: false,
            msgStatus: "Internal error during deletion",
            error: error.message
        });
    }
});



/**Codigo para gestionar las credenciales de Twilio**/

router.post('/addCTwilioCredentials', async (req, res) => {
    try {
        const {
            accountSID,
            authToken,
            phone,
            fee
        } = req.body;

        // Al usar un objeto vacío {}, MongoDB toma el primer registro que encuentre.
        // Si la colección está vacía, el 'upsert' creará el primero.
        const filter = {};

        const update = {
            accountSID,
            authToken,
            phone,
            fee
        };

        const updatedServer = await twilioModel.findOneAndUpdate(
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
})

router.post('/getTwilioCredentials', async (req, res) => {
    try {
        const response = await twilioModel.findOne();
        if (!response) {
            return res.status(404).json({
                status: false,
                msgStatus: "credentials not found"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "credentials fetched",
                data: response
            })
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching credentials",
            error: error.message
        })
    }
})


export default router;