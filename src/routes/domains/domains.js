import 'dotenv/config';
import express from 'express';
import axios from 'axios';
import domainsModel from '../../models/domainsModel.js';
import assignedDomains from '../../models/assignedDomainsModel.js';
import requirementsModel from '../../models/requirementsModel.js';

const router = express.Router();

router.post('/list', async (req, res) => {
    try {
        // Extraemos el username del cuerpo de la petición
        const { username } = req.body;

        // Creamos un objeto de filtro. 
        // Si username existe, lo añadimos al filtro; si no, traerá todo.
        const filter = username ? { username } : {};

        // Buscamos con el filtro y ordenamos por _id descendente
        const data = await domainsModel.find(filter).sort({ _id: -1 });

        return res.status(200).json({
            status: true,
            msgStatus: "Domains list fetched successfully",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching domains list",
            error: error.message
        });
    }
});

router.post("/add", async (req, res) => {
    try {
        const { domain, username } = req.body;

        // 1. Verificar si el dominio ya existe localmente para evitar llamadas innecesarias a la API
        const existingDomain = await domainsModel.findOne({ domain });
        if (existingDomain) {
            return res.status(400).json({
                status: false,
                msgStatus: "The domain is already registered in the system"
            });
        }

        // 2. Llamada a la API externa de Nginx
        const apiResponse = await axios.post(
            `${process.env.URL_DOMAINS}api/nginx/domains`,
            { domain },
            {
                headers: { 'Content-Type': 'application/json' },
            }
        );

        // 3. Si la API externa responde con éxito, guardamos en nuestra DB
        if (apiResponse.data.status) {
            const newDomain = new domainsModel({
                domain,
                username, // Asociamos el dominio al usuario que lo agrega
                createdAt: new Date()
            });

            await newDomain.save();

            return res.status(200).json({
                status: true,
                msgStatus: "Domain successfully added to Nginx and DB",
                data: newDomain
            });
        }

        // Si la API externa falló, devolvemos su respuesta de error
        return res.status(400).json(apiResponse.data);

    } catch (error) {
        console.error("Error en el proceso de agregar dominio:", error);

        // Manejo específico para error de duplicado de MongoDB (Código 11000)
        if (error.code === 11000) {
            return res.status(409).json({
                status: false,
                msgStatus: "Error: The domain already exists in the database."
            });
        }

        return res.status(500).json({
            status: false,
            msgStatus: "Error adding domain",
            error: error.message
        });
    }
});

router.post('/delete', async (req, res) => {
    try {
        const { domain } = req.body;

        // 1. Verificación previa: ¿El dominio existe en nuestra DB?
        const domainExists = await domainsModel.findOne({ domain });
        if (!domainExists) {
            return res.status(404).json({
                status: false,
                msgStatus: "The domain does not exist in the local database"
            });
        }

        // 2. Intentar borrar en la API externa de Nginx
        const apiResponse = await axios.post(
            `${process.env.URL_DOMAINS}api/nginx/domains/delete`,
            { domain },
            {
                headers: { 'Content-Type': 'application/json' },
            }
        );

        // 3. Solo si Nginx confirma el borrado, procedemos localmente
        if (apiResponse.data.status) {
            // Usamos findOneAndDelete porque buscamos por el string del dominio, no por _id
            const deletedDomain = await domainsModel.findOneAndDelete({ domain });

            await requirementsModel.findOneAndUpdate(
                { username, domain },
                { $set: { domain: "" }},
                { new: true } // Para que devuelva el documento ya actualizado
            );

            return res.status(200).json({
                status: true,
                msgStatus: "Domain removed from Nginx and database",
                data: deletedDomain
            });
        } else {
            // Si Nginx falla (por ejemplo, el archivo no existe allá), reportamos el error
            return res.status(400).json({
                status: false,
                msgStatus: "The domain could not be removed",
                apiError: apiResponse.data
            });
        }

    } catch (error) {
        console.error("Error al eliminar dominio:", error);
        return res.status(500).json({
            status: false,
            msgStatus: "Internal error processing deletion",
            error: error.message
        });
    }
});

router.post('/assignDomain', async (req, res) => {
    try {
        const { username, domain } = req.body;

        // 1. Verificamos existencia en ambas colecciones en paralelo
        const [countDomains, countAssigned] = await Promise.all([
            domainsModel.countDocuments({ domain, username }),
            assignedDomains.countDocuments({ domain, username })
        ]);

        const existsInAny = (countDomains + countAssigned) > 0;

        if (existsInAny) {
            return res.status(200).json({
                status: true,
                exists: true,
                msgStatus: "The domain already exists in one or both collections."
            });
        } else {
            // 2. Si no existe en ninguno, procedemos a crearlo
            const newAssignment = new assignedDomains({
                username,
                domain
            });

            await newAssignment.save();

            return res.status(201).json({ // 201 Created es ideal para creaciones
                status: true,
                exists: false, // Indicamos que originalmente no existía
                msgStatus: "The domain has been successfully assigned.",
                data: newAssignment
            });
        }

    } catch (error) {
        console.error("Error en el proceso de asignación:", error);
        return res.status(500).json({
            status: false,
            msgStatus: "Internal error processing assignment",
            error: error.message
        });
    }
});

router.post('/listAssignDomain', async (req, res) => {
    try {
        // Extraemos el username del cuerpo de la petición
        const { username } = req.body;

        // Creamos un objeto de filtro. 
        // Si username existe, lo añadimos al filtro; si no, traerá todo.
        const filter = username ? { username } : {};

        // Buscamos con el filtro y ordenamos por _id descendente
        const data = await assignedDomains.find(filter).sort({ _id: -1 });

        return res.status(200).json({
            status: true,
            msgStatus: "Domains list fetched successfully",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching domains list",
            error: error.message
        });
    }
});

router.post('/deleteAssignDomain', async (req, res) => {
    try {
        const { domain, username } = req.body;

        // 1. Verificación previa: ¿El dominio existe en nuestra DB?
        const domainExists = await assignedDomains.findOne({ domain, username });
        if (!domainExists) {
            return res.status(404).json({
                status: false,
                msgStatus: "The domain does not exist in the local database"
            });
        }


        const deletedDomain = await assignedDomains.findOneAndDelete({ domain, username });
        if (deletedDomain) {
            // Caso de éxito: Se encontró y se borró
            await requirementsModel.findOneAndUpdate(
                { username, domain },
                { $set: { domain: "" }},
                { new: true } // Para que devuelva el documento ya actualizado
            );

            return res.status(200).json({
                status: true,
                msgStatus: "Successfully deleted domain",
                data: deletedDomain
            });
        } else {
            // Caso "No encontrado": No hubo error de servidor, pero el registro no existía
            return res.status(404).json({ // 404 es más preciso para "No encontrado"
                status: false,
                msgStatus: "Domain not found or already deleted",
                data: null
            });
        }

    } catch (error) {
        console.error("Error al eliminar dominio:", error);
        return res.status(500).json({
            status: false,
            msgStatus: "Internal error processing deletion",
            error: error.message
        });
    }
});

export default router;
