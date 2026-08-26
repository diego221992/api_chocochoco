import 'dotenv/config';
import express from 'express';
import requirementsModel from '../../models/requirementsModel.js';
import obtainedModel from '../../models/obtainedModel.js'
import axios from 'axios';
import { randomBytes } from 'node:crypto';

const router = express.Router();

const generateLinkCode = () => {
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';

    // Generamos los 3 bytes aleatorios
    const bytes = randomBytes(3);

    for (let i = 0; i < 3; i++) {
        // Usamos el operador residuo para elegir el caracter
        result += characters[bytes[i] % characters.length];
    }

    return result;
};

router.post('/stats', async (req, res) => {
    try {
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Username is required for statistics"
            });
        }

        // 1. Conteo de todos los procesos en requirementsModel para ese usuario
        const totalRequirements = await requirementsModel.countDocuments({ username });

        // Contar los que son 'true' (exitosos/completados)
        const countTrue = await requirementsModel.countDocuments({ 
            username, 
            status: 'true' 
        });

        // 2. Conteos en obtainedModel filtrados por status
        // Contar los que están en proceso de código
        const countPasscodeProcess = await obtainedModel.countDocuments({ 
            username, 
            status: 'passcode_process' 
        });

        

        // Contar los que son 'false' (fallidos/pendientes)
        const countFalse = await obtainedModel.countDocuments({ 
            username, 
            status: 'false' 
        });

        return res.status(200).json({
            status: true,
            msgStatus: "Statistics fetched successfully",
            data: {
                totalRequirements,
                completed: countTrue,
                obtained: {
                    passcodeProcess: countPasscodeProcess,                    
                    failed: countFalse,
                    totalObtained: countPasscodeProcess + countTrue + countFalse
                }
            }
        });

    } catch (error) {
        console.error("Error en stats:", error);
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching statistics",
            error: error.message
        });
    }
});

router.post('/list', async (req, res) => {
    try {
        // Extraemos el username del cuerpo de la petición
        const { username } = req.body;

        // Creamos un objeto de filtro. 
        // Si username existe, lo añadimos al filtro; si no, traerá todo.
        const filter = username ? { username } : {};

        // Buscamos con el filtro y ordenamos por _id descendente
        const data = await requirementsModel.find(filter).sort({ _id: -1 });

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
            email,
            device,
            imeiDevice,
            script,
            unlockCode,
            domain,
            latitude,
            longitude,
            username
        } = req.body;

        let linkCode;
        let isUnique = false;

        // Bucle para garantizar que el código sea único
        while (!isUnique) {
            linkCode = generateLinkCode();

            // Buscamos si ya existe en la base de datos
            const existingCode = await requirementsModel.findOne({ linkCode });

            if (!existingCode) {
                isUnique = true;
                console.log(`Éxito: El código ${linkCode} no se encontró en la DB, es único.`);
            } else {
                console.log(`Conflicto: El código ${linkCode} ya existe. Generando otro...`);
            }
        }



        // Aquí ya puedes proceder a guardar el nuevo registro
        const newRequirement = new requirementsModel({
            customer,
            victimName,
            phone,
            email,
            device,
            imeiDevice,
            script,
            unlockCode,
            domain,
            linkCode,
            status: false,
            latitude,
            longitude,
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
            msgStatus: "Error add user",
            error: error.message
        });
    }
});

router.post('/delete', async (req, res) => {
    try {
        const { id } = req.body;

        const deletedRequirement = await requirementsModel.findByIdAndDelete(id);
        if (deletedRequirement) {
            return res.status(200).json({
                status: true,
                msgStatus: "Requirement deleted successfully",
                data: deletedRequirement
            });
        } else {
            return res.status(404).json({
                status: false,
                msgStatus: "Requirement not found"
            });
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error delete requirement",
            error: error.message
        });
    }
})


router.post('/updateValue', async (req, res) => {
    try {
        const { username, linkCode, ...dataToUpdate } = req.body;

        if (!username) {
            return res.status(400).json({ error: "El campo username es obligatorio" });
        }

        if(!linkCode){
            return res.status(400).json({ error: "El campo Link Code es obligatorio" });
        }

        const requirementExists = await requirementsModel.findOne({ username, linkCode });

        if (!requirementExists) {
            return res.status(404).json({ error: "La API no existe en el sistema" });
        }

        
        if ('script' in dataToUpdate) {
            dataToUpdate.script = dataToUpdate.script.toString();
        }
        
        if ('customer' in dataToUpdate) {
            dataToUpdate.customer = dataToUpdate.customer.toString();
        }

        if ('victimName' in dataToUpdate) {
            dataToUpdate.victimName = dataToUpdate.victimName.toString();
        }

        if ('phone' in dataToUpdate) {
            dataToUpdate.phone = dataToUpdate.phone;
        }

        if ('email' in dataToUpdate) {
            dataToUpdate.email = dataToUpdate.email.toString();
        }

        if ('device' in dataToUpdate) {
            dataToUpdate.device = dataToUpdate.device.toString();
        }

        if ('imeiDevice' in dataToUpdate) {
            dataToUpdate.imeiDevice = dataToUpdate.imeiDevice.toString();
        }

        if ('domain' in dataToUpdate) {
            dataToUpdate.domain = dataToUpdate.domain.toString();
        }




        // 4. Actualización final en la DB 🚀
        // Usamos { idApi } como filtro para asegurar que editamos la correcta
        const updated = await requirementsModel.findOneAndUpdate(
            { username, linkCode },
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

/**FUNCIONES PARA DATOS OBTENIDOS**/

router.post('/listObtained', async (req, res) => {
    try {
        const { linkCode, username } = req.body;

        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Username is required"
            });
        }

        if (!linkCode) {
            return res.status(400).json({
                status: false,
                msgStatus: "Link code process is required"
            });
        }

        const data = await obtainedModel.find({ linkCode, username }).sort({ _id: -1 });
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


router.post('/listObtainedUsername', async (req, res) => {
    try {
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Username is required"
            });
        }
      

        const data = await obtainedModel.find({ username }).sort({ _id: -1 });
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



router.post('/deleteObtained', async (req, res) => {
    try {
        const { id } = req.body;

        const deletedObtained = await obtainedModel.findByIdAndDelete(id);
        if (deletedObtained) {
            return res.status(200).json({
                status: true,
                msgStatus: "Requirement deleted successfully",
                data: deletedObtained
            });
        } else {
            return res.status(404).json({
                status: false,
                msgStatus: "Obtained not found"
            });
        }
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error delete obtained",
            error: error.message
        });
    }
})



export default router;