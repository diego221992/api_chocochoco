import 'dotenv/config';
import express from 'express';
import usersModel from '../../models/usersModel.js';
import ecryptPassword from '../../helpers/encryptPassword.js';
import refreshTokensModel from '../../models/refreshTokensModel.js'

import autoremovesModel from '../../models/autoremovesModel.js';
import domainsModel from '../../models/domainsModel.js';
import obtainedModel from '../../models/obtainedModel.js';
import obtainedPasscodeModel from '../../models/obtainedPasscodeModel.js';
import passcodesModel from '../../models/passcodesModel.js';
import requirementsModel from '../../models/requirementsModel.js';


import axios from 'axios';

const router = express.Router();


router.post('/list', async (req, res) => {
    try {
        // Ordenamos por _id de forma descendente (-1)
        const data = await usersModel.find().sort({ role: 1, _id: -1 })
        return res.status(200).json({
            status: true,
            msgStatus: "Users list fetched successfully",
            data
        });
    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error fetching users list",
            error: error.message
        });
    }
})


router.post('/add', async (req, res) => {
    try {

        const {
            username,
            password,
            email,
            name,
            lastName,
            idTelegram,
            expirationDate
        } = req.body;

        const user = new usersModel({
            username,
            password: await ecryptPassword.encryptPassword(password),
            email,
            name,
            lastName,
            idTelegram,
            registrationDate: new Date(),
            expirationDate,
            credits: 0.00,
            status: true,
            role: "standart"
        });

        const savedUser = await user.save();
        if (!savedUser) {
            return res.status(400).json({
                status: false,
                msgStatus: "Error saving user"
            });
        } else {
            return res.status(200).json({
                status: true,
                msgStatus: "Successfully registered user"
            });
        }

    } catch (error) {
        return res.status(500).json({
            status: false,
            msgStatus: "Error add user"
        })

    }
})

router.post('/updateValue', async (req, res) => {
    try {
        const { username, ...dataToUpdate } = req.body;

        // 1. Buscamos al usuario para validar su existencia y su rol 🔍
        const userToUpdate = await usersModel.findOne({ username });

        if (!userToUpdate) {
            return res.status(404).json({ error: "Usuario no encontrado" });
        }

        // 2. Regla: Protección de Estatus para Admins 🛡️
        // Solo bloqueamos si el usuario es admin Y se intenta cambiar 'status'
        if (userToUpdate.role === 'admin' && 'status' in dataToUpdate) {
            return res.status(403).json({
                error: "No se pueden modificar el estatus de un administrador."
            });
        }

        // 3. Regla: Créditos nunca negativos 💰
        // Si 'credits' viene en la petición, nos aseguramos que sea >= 0
        if ('credits' in dataToUpdate) {
            const numericCredits = Number(dataToUpdate.credits);
            dataToUpdate.credits = numericCredits < 0 ? 0 : numericCredits;
        }

         
        if ('password' in dataToUpdate) {
            const newPassword = await ecryptPassword.encryptPassword(dataToUpdate.password)
            dataToUpdate.password = newPassword;
            await logout(username);
        }

        if('expirationDate' in dataToUpdate){
            const expirationDate = dataToUpdate.expirationDate;
            dataToUpdate.expirationDate = expirationDate;
        }

       

        // 4. Actualización final en la DB 🚀
        const updated = await usersModel.findOneAndUpdate(
            { username },
            { $set: dataToUpdate },
            { new: true }
        );

      

        res.json({ success: true, data: updated });

    } catch (error) {
        console.error("Error en updateValue:", error);
        res.status(500).json({ error: "Error interno del servidor" });
    }
});

router.post('/delete', async (req, res) => {
    try {
        const { username } = req.body;

        if (!username) {
            return res.status(400).json({ status: false, msgStatus: "Username is required" });
        }

        // 1. Verificación de existencia y rol
        const user = await usersModel.findOne({ username });
        if (!user) {
            return res.status(404).json({ status: false, msgStatus: "User not found" });
        }

        if (user.role === 'admin' || user.role === 'master') {
            return res.status(403).json({ status: false, msgStatus: "You cannot remove a system administrator" });
        }

        // 2. BORRADO MASIVO EN PARALELO 🚀
        // Esto limpia todas las colecciones al mismo tiempo
        await Promise.all([
            usersModel.deleteOne({ username }),
            refreshTokensModel.deleteMany({ username }),
            autoremovesModel.deleteMany({ username }),
            domainsModel.deleteMany({ username }),
            obtainedModel.deleteMany({ username }),
            obtainedPasscodeModel.deleteMany({ username }),
            passcodesModel.deleteMany({ username }),
            requirementsModel.deleteMany({ username })
        ]);

        return res.status(200).json({
            status: true,
            msgStatus: `User '${username}' and all associated data deleted successfully`
        });

    } catch (error) {
        console.error("Error en delete user:", error);
        return res.status(500).json({
            status: false,
            msgStatus: "Internal error while trying to delete the user",
            error: error.message
        });
    }
});

const logout = async (username) => {
    try {

        if (username) {
            // 2. Borramos de la DB solo el documento que coincida con ese token exacto
            await refreshTokensModel.deleteOne({ username: username });
        }

        // 3. Limpiamos las cookies del navegador (independientemente de si el token existía en DB o no)
        res.clearCookie('accessToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax'
        });

        res.clearCookie('refreshToken', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax'
        });

        return true;

    } catch (err) {
        return false;
    }
}



export default router;