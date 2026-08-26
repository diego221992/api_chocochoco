import 'dotenv/config';
import express from 'express';
import smsApisModel from '../../models/smsApisModel.js';
import smsTemplaesModel from '../../models/smsTemplatesModel.js';
import usersModel from '../../models/usersModel.js';
import smsSenderHelpers from '../../helpers/sender/senderGlobal.js'

const router = express.Router();

router.post('/sendSMS', async (req, res) => {
    try {
        const { username, api, phoneNumber, message } = req.body;

        const user = await usersModel.findOne({ username });
        if (!user) {
            return res.status(404).json({ status: false, message: "Usuario no encontrado" });
        }

        const apiConfig = await smsApisModel.findOne({ idApi: api });
        if (!apiConfig) {
            return res.status(404).json({ status: false, message: "Configuración de API no encontrada" });
        }

        const cost = parseFloat(apiConfig.fee) || 0;
        const userCredits = parseFloat(user.credits) || 0;

        // --- NUEVA VALIDACIÓN DE SALDO EN 0 ---
        if (userCredits <= 0) {
            return res.status(403).json({
                status: false,
                message: "No tienes créditos disponibles (Saldo: 0). Por favor recarga."
            });
        }

        // Validación de saldo insuficiente para el costo específico
        if (userCredits < cost) {
            return res.status(403).json({
                status: false,
                message: `Saldo insuficiente para esta API. Créditos: ${userCredits}, Costo: ${cost}`
            });
        }      
      
        const sent = await smsSenderHelpers.sendSMS(
            apiConfig,
            api,
            phoneNumber,
            message
        );

       // if (sent.ok === true) {
          if (sent.ok) {
            // Descontar y redondear a 2 decimales para evitar problemas de coma flotante
            const nuevoSaldo = (userCredits - cost).toFixed(2);
            
            user.credits = parseFloat(nuevoSaldo);
            await user.save();

            return res.status(200).json({
                status: true,
                message: "Mensaje Enviado con éxito",
                remainingCredits: user.credits
            });
        } else {
            return res.status(400).json({
                status: false,
                message: "La API de SMS rechazó el envío",
                error: enviado
            });
        }

    } catch (error) {
        console.error("Error en sendSMS:", error.message);
        res.status(500).json({
            status: false,
            message: "Error interno en el servidor",
            details: error.message
        });
    }
});

export default router;