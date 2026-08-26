import 'dotenv/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid'; // Nota: uuid usa desestructuración para v4
import ecryptPassword from '../../helpers/encryptPassword.js';
import usersModel from '../../models/usersModel.js';
import refreshTokensModel from '../../models/refreshTokensModel.js'


const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_SECRET_REFRESH = process.env.JWT_SECRET_REFRESH;


router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const isProduction = process.env.NODE_ENV === 'production';
    const sessionId = uuidv4();

    const user = await usersModel.findOne({
      username: username.toLowerCase().replace(/\s+/g, "")
    });

    if (!user) {
      return res.status(401).json({ status: false, msgStatus: "Invalid username" });
    }

    const validPassword = await ecryptPassword.matchPassword(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ status: false, msgStatus: "Invalid password" });
    }

    const body = { _id: user.id, username: user.username };

    // Generar Access Token (30m)
    const token = jwt.sign({ user: body }, JWT_SECRET, { expiresIn: '30m' });

    // Generar Refresh Token (7d)
    const refreshToken = jwt.sign({ user: body }, JWT_SECRET_REFRESH, { expiresIn: '7d' });

    // Fecha de expiración para MongoDB (TTL)
    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + 7);

    // PERSISTENCIA EN BASE DE DATOS
    // Usamos findOneAndUpdate con upsert para evitar duplicados del mismo usuario
    await refreshTokensModel.findOneAndUpdate(
      { username: user.username },
      {
        session_id: sessionId,
        token: refreshToken,
        expiresAt: expirationDate
      },
      { upsert: true }
    );

    // Cookies
    res.cookie('accessToken', token, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'None' : 'Lax',
      maxAge: 30 * 60 * 1000
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'None' : 'Lax',
      maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
      status: true,
      msgStatus: "Login successful",
      response: {
        username: user.username,
        name: user.name,
        lastName: user.lastName,
        email: user.email,
        status: user.status,
        role: user.role,
        credits: user.credits,
        registrationDate: user.registrationDate,
        expirationDate: user.expirationDate
      }
    });

  } catch (err) {
    console.error("Login Error:", err);
    return res.status(500).json({
      status: false,
      msgStatus: "Server error",
      response: { error: err.message }
    });
  }
});

router.post('/refreshToken', async (req, res) => {
  try {
    // 1. Obtener el token de las cookies
    const refreshToken = req.cookies.refreshToken;
    const isProduction = process.env.NODE_ENV === 'production';

    if (!refreshToken) {
      return res.status(401).json({ status: false, msgStatus: "Refresh Token not found" });
    }

    // 2. Verificar la firma del JWT
    let payload;
    try {
      payload = jwt.verify(refreshToken, JWT_SECRET_REFRESH);
    } catch (err) {
      return res.status(403).json({ status: false, msgStatus: "Invalid or expired refresh token" });
    }

    // 3. Buscar en la base de datos para asegurar que el token no ha sido revocado
    const storedToken = await refreshTokensModel.findOne({
      username: payload.user.username,
      token: refreshToken
    });

    if (!storedToken) {
      return res.status(403).json({ status: false, msgStatus: "Token revoked or session ended" });
    }

    const user = await usersModel.findById(payload.user._id);

    if (!user) {
      return res.status(404).json({ status: false, msgStatus: "User no longer exists" });
    }

    // 4. Generar un nuevo Access Token
    const newBody = { _id: payload.user._id, username: payload.user.username };
    const newAccessToken = jwt.sign({ user: newBody }, JWT_SECRET, {
      expiresIn: '30m'
    });

    // 5. Enviar la nueva cookie de acceso
    res.cookie('accessToken', newAccessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? 'None' : 'Lax',
      maxAge: 30 * 60 * 1000
    });

    return res.status(200).json({
      status: true,
      msgStatus: "Token refreshed successfully",
      response: {
        username: user.username,
        name: user.name,
        lastName: user.lastName,
        email: user.email,
        status: user.status,
        role: user.role,
        credits: user.credits,
        registrationDate: user.registrationDate,
        expirationDate: user.expirationDate
      }
    });

  } catch (err) {
    console.error("Refresh Error:", err);
    return res.status(500).json({
      status: false,
      msgStatus: "Server error during token refresh",
      response: { error: err.message }
    });
  }
});


router.post('/logout', async (req, res) => {
  try {
    // 1. Extraemos el token de la cookie que viene en la petición
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      // 2. Borramos de la DB solo el documento que coincida con ese token exacto
      await refreshTokensModel.deleteOne({ token: refreshToken });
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

    return res.status(200).json({ status: true, msgStatus: "Logged out successfully" });
  } catch (err) {
    console.error("Logout Error:", err);
    return res.status(500).json({ status: false, msgStatus: "Error during logout" });
  }
});


export default router;