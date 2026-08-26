import 'dotenv/config';
import express from 'express';
import twilioModel from '../../models/twilioModel.js';
import obtainedPasscodeModel from '../../models/obtainedPasscodeModel.js';
import usersModel from '../../models/usersModel.js';
import axios from 'axios';
import twilio from 'twilio';

const router = express.Router();
const { VoiceResponse } = twilio.twiml;

router.post('/call', async (req, res) => {
    const { username, phone, method, codeUnlock } = req.body;

    try {

        // 1. Obtenemos las credenciales desde la base de datos
        const twilioData = await twilioModel.findOne(); // O el filtro que necesites

        const callApi = await axios.post(`https://api-call-6m15.onrender.com/api/check-balance`, {
            user: "user02"
        },
            {
                headers: {
                    'Content-Type': 'application/json'
                }
            })

        if (callApi.data.status === false) {
            return res.status(402).json({ status: false, message: 'Insufficient credit' });
        }

        if (!twilioData) {
            return res.status(404).json({ status: false, message: 'Twilio configuration not found' });
        }

        const users = await usersModel.findOne({ username })
        if (users?.credits <= 0) {
            return res.status(402).json({ status: false, message: 'Insufficient credit' });
        }

        const { accountSID, authToken, phone: senderNumber } = twilioData;

        // 2. Instanciamos el cliente con los datos obtenidos
        const client = twilio(accountSID, authToken);

        let params = new URLSearchParams({
            username,
            phone,
            method,
            codeUnlock
        });

        // 3. Realizamos la llamada
        const call = await client.calls.create({
            from: senderNumber, // Usando el campo 'phone' de tu DB
            to: phone,          // El número destino que viene en el body
            url: `${process.env.URL_PASSCODE}call/app.php?${params.toString()}`
        });

        console.log('Llamada iniciada:', call.sid);
        res.status(200).json({ status: true, sid: call.sid });

    } catch (error) {
        console.log('Ocurrio un error ', error);
        res.status(500).json({ status: false, message: error.message });
    }
});

router.post('/inProgress', async (req, res) => {
    try {
        const { sid, username } = req.body;
        const twilioData = await twilioModel.findOne();

        if (!twilioData) {
            return res.status(404).json({ status: false, message: 'Twilio configuration not found' });
        }

        const { accountSID, authToken } = twilioData;
        const client = twilio(accountSID, authToken);

        // Esperamos la respuesta de Twilio de forma limpia
        const call = await client.calls(sid).fetch();

      
        console.log(`Estado de la llamada ${sid}:`, call.status);
        console.log(`Duración de la llamada ${sid}:`, call.duration);
        if (call.status === 'completed') {
            const callApi = await axios.post(`https://api-call-6m15.onrender.com/api/deduct-balance`, {
                user: "user02",
                duration: call.duration,
                number: call.to
            },
                {
                    headers: {
                        'Content-Type': 'application/json'
                    }
                }
            )

             console.log(callApi.data)
        }

       

        return res.status(200).json({
            status: true,
            statusCall: call.status,
            // Twilio devuelve el precio como un string negativo (ej: "-0.0130"), 
            // usamos Math.abs y parseFloat si necesitas procesar el número positivo.
            cost: call.price ? Math.abs(parseFloat(call.price)) : 0,
            currency: call.priceUnit || 'USD'
        });

    } catch (error) {
        console.log('Ocurrio un error ', error);
        return res.status(500).json({ status: false, message: error.message });
    }
});

router.post('/updateCredits', async (req, res) => {
    try {
        const { username } = req.body;
        const user = await usersModel.findOne({ username });
        const twilioData = await twilioModel.findOne();

        const cost = parseFloat(twilioData.fee) || 0;
        const userCredits = parseFloat(user.credits) || 0;

        if (userCredits <= 0) {
            return res.status(403).json({
                status: false,
                message: "No tienes créditos disponibles (Saldo: 0). Por favor recarga."
            });
        }

        if (userCredits < cost) {
            return res.status(403).json({
                status: false,
                message: `Saldo insuficiente para esta API. Créditos: ${userCredits}, Costo: ${cost}`
            });
        }

        const newCredit = (userCredits - cost).toFixed(2);

        user.credits = parseFloat(newCredit);
        await user.save();

        return res.status(200).json({
            status: true,
            message: "Saldo actualizado",
            remainingCredits: user.credits
        });


    } catch (error) {
        console.log('Ocurrio un error ', error);
        return res.status(500).json({ status: false, message: error.message });
    }
})

router.post('/terminateCall', async (req, res) => {
    const { sid } = req.body;

    if (!sid) {
        return res.status(400).json({ status: false, message: 'Call SID is required' });
    }

    try {
        // 1. Obtenemos las credenciales
        const twilioData = await twilioModel.findOne();
        if (!twilioData) {
            return res.status(404).json({ status: false, message: 'Twilio configuration not found' });
        }

        const { accountSID, authToken } = twilioData;
        const client = twilio(accountSID, authToken);

        // 2. Actualizamos el estado de la llamada a 'completed'
        // Esto cuelga la llamada inmediatamente si está activa o repicando.
        await client.calls(sid).update({ status: 'completed' });

        console.log(`Llamada ${sid} finalizada manualmente por el usuario.`);

        return res.status(200).json({
            status: true,
            message: 'Llamada finalizada correctamente'
        });

    } catch (error) {
        console.error('Error al terminar la llamada:', error);

        // Manejo específico si la llamada ya había terminado
        if (error.code === 20404) {
            return res.status(404).json({ status: false, message: 'La llamada ya no existe o ya terminó' });
        }

        return res.status(500).json({ status: false, message: error.message });
    }
});


router.post('/addCode', async (req, res) => {
    try {
        const { username, method, phone, codeUnlock

        } = req.body;
        const newRequirement = new obtainedPasscodeModel({
            username,
            phone,
            codeUnlock,
            createdAt: new Date()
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
            msgStatus: "Error add code",
            error: error.message
        });
    }
})

export default router;