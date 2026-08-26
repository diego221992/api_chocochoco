import 'dotenv/config';
import express from 'express';
import smsApisModel from '../../models/smsApisModel.js';
import smsTemplaesModel from '../../models/smsTemplatesModel.js';
import axios from 'axios';

const router = express.Router();

router.post('/add', async (req, res) => {
    try {

        const {
            name,
            description,
            urlApi,
            fee
        } = req.body;

        const api = new smsApisModel({
            name,
            description,
            urlApi,
            fee
        });

        const savedApi = await api.save();
        if (!savedApi) {
            return res.status(400).json({
                status: false,
                msgStatus: "Error saving Api SMS"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "Successfully registered Api SMS"
            });
        }

    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error add Api SMS"
        })

    }
})

router.post('/list', async (req, res) => {
    try {

        const data = await smsApisModel.find().sort({ _id: -1 });
        return res.status(200).json({
            status: true,
            msgStatus: "SMS apis list fetched successfully",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching SMS apis list",
            error: error.message
        });
    }
});

router.post('/updateValue', async (req, res) => {
    try {
        const { idApi, ...dataToUpdate } = req.body;

        // 1. Validamos que el idApi esté presente
        if (!idApi) {
            return res.status(400).json({ error: "El campo idApi es obligatorio" });
        }

        // 2. Buscamos la API para validar que existe 🔍
        const apiExists = await smsApisModel.findOne({ idApi });

        if (!apiExists) {
            return res.status(404).json({ error: "La API no existe en el sistema" });
        }

        // Regla para Fee: Convertir a número y evitar negativos
        if ('fee' in dataToUpdate) {
            const numericFee = Number(dataToUpdate.fee);

            // Validamos que sea un número válido y no negativo
            if (!isNaN(numericFee) && numericFee >= 0) {
                // .toFixed(3) lo convierte a string con 3 decimales, 
                // luego Number() lo vuelve a convertir a número.
                dataToUpdate.fee = Number(numericFee.toFixed(3));
            } else {
                dataToUpdate.fee = 0;
            }
        }

        // Regla para Description: Limpiar espacios innecesarios
        if ('description' in dataToUpdate) {
            dataToUpdate.description = dataToUpdate.description.toString().trim();
        }

        // 4. Actualización final en la DB 🚀
        // Usamos { idApi } como filtro para asegurar que editamos la correcta
        const updated = await smsApisModel.findOneAndUpdate(
            { idApi: idApi },
            { $set: dataToUpdate },
            { new: true } // Para que devuelva el documento ya actualizado
        );

        res.json({
            success: true,
            message: "Values ​​updated correctly",
            data: updated
        });

    } catch (error) {
        console.error("Error en updateValue:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

router.post('/deleteApi', async (req, res) => {
    try {
        const { _id } = req.body;

        const deletedTeplate = await smsApisModel.findByIdAndDelete(_id);
        if (deletedTeplate) {
            return res.status(200).json({
                status: true,
                msgStatus: "Api deleted successfully",
                data: deletedTeplate
            });
        } else {
            return res.status(404).json({
                status: false,
                msgStatus: "Api not found"
            });
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error delete Api",
            error: error.message
        });
    }
})



/* CODIGO PARA ADMINISTRACIÓN DE PLANTILLAS */

router.post('/listTemplates', async (req, res) => {
    try {

        const data = await smsTemplaesModel.find().sort({ _id: -1 });
        return res.status(200).json({
            status: true,
            msgStatus: "Templates list fetched successfully",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching Templates list",
            error: error.message
        });
    }
});


router.post('/addTemplate', async (req, res) => {
    try {

        const {
            name,
            description
        } = req.body;

        const template = new smsTemplaesModel({
            name,
            description,
            createdAt: new Date()
        });

        const savedtemplate = await template.save();
        if (!savedtemplate) {
            return res.status(400).json({
                status: false,
                msgStatus: "Error saving template SMS"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "Successfully registered template SMS"
            });
        }

    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error add template SMS"
        })

    }
})

router.post('/updateValueTemplate', async (req, res) => {
    try {
        const { _id, ...dataToUpdate } = req.body;

        // 1. Validamos que el idApi esté presente
        if (!_id) {
            return res.status(400).json({ error: "El campo id es obligatorio" });
        }

        // 2. Buscamos la API para validar que existe 🔍
        const templateExists = await smsTemplaesModel.findOne({ _id });

        if (!templateExists) {
            return res.status(404).json({ error: "La API no existe en el sistema" });
        }

        // Regla para Fee: Convertir a número y evitar negativos
        if ('name' in dataToUpdate) {
            dataToUpdate.name = dataToUpdate.name.toString();
        }

        // Regla para Description: Limpiar espacios innecesarios
        if ('description' in dataToUpdate) {
            dataToUpdate.description = dataToUpdate.description.toString();
        }

        // 4. Actualización final en la DB 🚀
        // Usamos { idApi } como filtro para asegurar que editamos la correcta
        const updated = await smsTemplaesModel.findOneAndUpdate(
            { _id: _id },
            { $set: dataToUpdate },
            { new: true } // Para que devuelva el documento ya actualizado
        );

        res.json({
            success: true,
            message: "Values ​​updated correctly",
            data: updated
        });

    } catch (error) {
        console.error("Error en updateValue:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

router.post('/deleteTemplate', async (req, res) => {
    try {
        const { _id } = req.body;

        const deletedTeplate = await smsTemplaesModel.findByIdAndDelete(_id);
        if (deletedTeplate) {
            return res.status(200).json({
                status: true,
                msgStatus: "Template deleted successfully",
                data: deletedTeplate
            });
        } else {
            return res.status(404).json({
                status: false,
                msgStatus: "Template not found"
            });
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error delete template",
            error: error.message
        });
    }
})


export default router;
