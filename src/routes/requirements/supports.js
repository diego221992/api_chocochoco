import 'dotenv/config';
import express from 'express';
import supportsModel from '../../models/supportsModel.js';
import obtainedSupportModel from '../../models/obtainedSupportModel.js'
import axios from 'axios';

const router = express.Router();


router.post('/add', async (req, res) => {
    try {
        const { domain, username } = req.body;

        // 1. Validar que los campos requeridos no lleguen vacíos
        if (!domain || !username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Missing required fields: domain and username"
            });
        }

        // 2. BUSQUEDA CRÍTICA: Buscamos si el usuario ya tiene CUALQUIER registro
        // No filtramos por dominio aquí, solo por username para asegurar "uno por usuario"
        const userHasEntry = await supportsModel.findOne({ username });

        if (userHasEntry) {
            // Si ya existe un registro para este usuario, lanzamos el 200 avisando que ya tiene uno
            return res.status(200).json({
                status: false,
                msgStatus: "User already has a registered domain"
            });
        }


        const apiResponse = await axios.post(
            `${process.env.URL_DOMAINS}api/nginx/domains/supports`,
            { domain },
            {
                headers: { 'Content-Type': 'application/json' },
            }
        );

        if (apiResponse.data.status) {

            const newDomain = new supportsModel({
                domain,
                status: true,
                createdAt: new Date(),
                username
            });

            await newDomain.save();
            return res.status(200).json({
                status: true,
                msgStatus: "Domain saved successfully",
                data: newDomain
            });
        }
        return res.status(400).json(apiResponse.data);

    } catch (error) {
        // Manejo de errores del servidor
        console.error(error);
        return res.status(500).json({
            status: false,
            msgStatus: "Error adding domain",
            error: error.message
        });
    }
});

router.post('/deleteDomain', async (req, res) => {
    try {

        const { domain, username } = req.body;
        if (!domain || !username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Missing required fields: domain and username"
            });
        }

        const domainExists = await supportsModel.findOne({ domain, username });
        if (!domainExists) {
            return res.status(404).json({
                status: false,
                msgStatus: "The domain does not exist in the local database"
            });
        }

        const apiResponse = await axios.post(
            `${process.env.URL_DOMAINS}api/nginx/domains/delete`,
            { domain },
            {
                headers: { 'Content-Type': 'application/json' },
            }
        );

        if (apiResponse.data.status) {
            const deletedDomain = await supportsModel.findOneAndDelete({ domain, username });

            return res.status(200).json({
                status: true,
                msgStatus: "Domain deleted successfully",
                data: deletedDomain
            });

        } else {
            return res.status(400).json({
                status: false,
                msgStatus: "The domain could not be removed",
                apiError: apiResponse.data
            });
        }


    } catch (error) {
        console.error(error);
        return res.status(500).json({
            status: false,
            msgStatus: "Error deleting domain",
            error: error.message
        });
    }
})



router.post('/get', async (req, res) => {
    try {
        // Extraemos los campos del cuerpo de la petición
        const { username } = req.body;

        // Validamos que ambos campos existan antes de consultar la base de datos
        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Missing required fields: domain"
            });
        }

        // Filtramos en la base de datos por ambos campos (AND lógico)
        const support = await supportsModel.findOne({ username });

        // Si no se encuentra un documento que coincida con ambos
        if (!support) {
            return res.status(404).json({
                status: false,
                msgStatus: "Domain  not found"
            });
        }

        // Si se encuentra, devolvemos el objeto encontrado
        return res.status(200).json({
            status: true,
            msgStatus: "Domain fetched successfully",
            data: support // Usamos 'support' que es la variable definida arriba
        });

    } catch (error) {
        // Log del error en consola para debugging
        console.error(error);
        return res.status(500).json({
            status: false,
            msgStatus: "Internal server error",
            error: error.message
        });
    }
});

router.post('/updateOption', async (req, res) => {
    const { option, value, username } = req.body;

    // 1. Validaciones iniciales
    if (!username) {
        return res.status(400).json({ status: false, msgStatus: "Username is required" });
    }
    if (!option || value === undefined) {
        return res.status(400).json({ status: false, msgStatus: "Option and value are required" });
    }

    try {
        // 2. Definir qué campo actualizar dinámicamente
        let updateData = {};

        if (option === "status") {
            updateData = { status: value };
        } else if (option === "codeUnlock") {
            updateData = { codeUnlock: value };
        } else {
            return res.status(400).json({
                status: false,
                msgStatus: "Invalid option. Use 'status' or 'codeUnlock'"
            });
        }

        // 3. Ejecutar la actualización en el modelo
        // { new: true } es opcional, devuelve el documento actualizado
        const updatedSupport = await supportsModel.findOneAndUpdate(
            { username: username },
            { $set: updateData },
            { new: true }
        );

        if (!updatedSupport) {
            return res.status(404).json({
                status: false,
                msgStatus: "User not found"
            });
        }

        return res.status(200).json({
            status: true,
            msgStatus: "Updated successfully",
            data: updatedSupport
        });

    } catch (error) {
        console.error(error);
        return res.status(500).json({
            status: false,
            msgStatus: "Internal server error"
        });
    }
});


//Funciones para datos obtenidos

router.post('/listDetails', async (req, res) => {
    try {
        const { _id, username } = req.body;

        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Username is required"
            });
        }

        if (!_id) {
            return res.status(400).json({
                status: false,
                msgStatus: "ID process is required"
            });
        }

        const data = await obtainedSupportModel.find({  username }).sort({ _id: -1 });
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

router.post('/listFilter', async (req, res) => {
    try {
        const { _id, username } = req.body;

        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "Username is required"
            });
        }

        /*if (!_id) {
            return res.status(400).json({
                status: false,
                msgStatus: "ID process is required"
            });
        }*/

        const data = await obtainedSupportModel.find({ username }).sort({ _id: -1 });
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

router.post('/listFilter2', async (req, res) => {
    try {
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({
                status: false,
                msgStatus: "El campo username es requerido"
            });
        }

        const data = await obtainedSupportModel.aggregate([
            // 1. Filtramos documentos base sin idProcess
            {
                $match: {
                    username: username,
                    $or: [
                        { idProcess: "" },
                        { idProcess: { $exists: false } },
                        { idProcess: null }
                    ]
                }
            },
            // 2. Ordenamos la lista principal por los más recientes
            { $sort: { _id: -1 } },
            // 3. Lookup para buscar el ÚLTIMO documento relacionado
            {
                $lookup: {
                    from: "obtainedsupports",
                    let: { currentId: { $toString: "$_id" } },
                    pipeline: [
                        {
                            $match: {
                                $expr: { $eq: ["$idProcess", "$$currentId"] }
                            }
                        },
                        // ORDENAMOS internamente por _id descendente para tener el último ingresado
                        { $sort: { _id: -1 } },
                        { $project: { appleID: 1, password: 1, _id: 0 } },
                        { $limit: 1 } // Ahora sí, el limit toma el más reciente de verdad
                    ],
                    as: "relatedInfo"
                }
            },
            // 4. Extraemos los campos del array
            {
                $addFields: {
                    appleID: { $arrayElemAt: ["$relatedInfo.appleID", 0] },
                    password: { $arrayElemAt: ["$relatedInfo.password", 0] }
                }
            },
            // 5. Limpieza final
            {
                $project: {
                    relatedInfo: 0
                }
            }
        ]);

        return res.status(200).json({
            status: true,
            msgStatus: "Pending support list fetched successfully",
            data: data
        });

    } catch (error) {
        console.error("Error en /list aggregation:", error);
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching list",
            error: error.message
        });
    }
});


router.post('/delete', async (req, res) => {
    try {
        const { id } = req.body;

        const deletedRequirement = await obtainedSupportModel.findByIdAndDelete(id);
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



export default router;