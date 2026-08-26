import 'dotenv/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import ecryptPassword from '../../helpers/encryptPassword.js';
import usersModel from '../../models/usersModel.js';
import refreshTokensModel from '../../models/refreshTokensModel.js'

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_SECRET_REFRESH = process.env.JWT_SECRET_REFRESH;

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const sessionId = uuidv4();

    const cleanUsername = username.trim().replace(/\s+/g, "");

    const user = await usersModel.findOne({
      username: { $regex: new RegExp(`^${cleanUsername}$`, 'i') }
    });

    // 1. Validar si el usuario existe
    if (!user) {
      return res.status(401).json({ status: false, msgStatus: "Invalid username" });
    }

    // 2. Validar status (No aplica para admin)
    // Si el status es falso Y el usuario NO es admin, bloqueamos
    if (user.status === false && user.role !== 'admin') {
      return res.status(403).json({
        status: false,
        msgStatus: "Your account is disabled. Please contact support."
      });
    }

    // 3. Validar expiración (No aplica para admin)
    const currentDate = new Date();

    if (user.role !== 'admin' && user.expirationDate) {
      const expDate = new Date(user.expirationDate);

      // Creamos el límite: el inicio del día SIGUIENTE al vencimiento
      const deadline = new Date(
        expDate.getFullYear(),
        expDate.getMonth(),
        expDate.getDate() + 1
      );

      // Si la fecha actual ya alcanzó ese "mañana", entonces bloqueamos
      if (currentDate >= deadline) {
        return res.status(403).json({
          status: false,
          msgStatus: "Your subscription has expired. Please renew your access."
        });
      }
    }

    // 4. Validar contraseña (ESTO SÍ APLICA PARA TODOS, INCLUIDO ADMIN)
    const validPassword = await ecryptPassword.matchPassword(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ status: false, msgStatus: "Invalid password" });
    }

    // --- El resto del proceso de tokens y cookies se mantiene igual ---
    const body = { _id: user.id, username: user.username };
    const token = jwt.sign({ user: body }, JWT_SECRET, { expiresIn: '30m' });
    const refreshToken = jwt.sign({ user: body }, JWT_SECRET_REFRESH, { expiresIn: '7d' });

    const expirationDate = new Date();
    expirationDate.setDate(expirationDate.getDate() + 7);

    await refreshTokensModel.findOneAndUpdate(
      { username: user.username },
      {
        session_id: sessionId,
        token: refreshToken,
        expiresAt: expirationDate
      },
      { upsert: true }
    );

    res.cookie('accessToken', token, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
      maxAge: 30 * 60 * 1000
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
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
    const refreshToken = req.cookies.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({ status: false, msgStatus: "Refresh Token not found" });
    }

    let payload;
    try {
      payload = jwt.verify(refreshToken, JWT_SECRET_REFRESH);
    } catch (err) {
      return res.status(403).json({ status: false, msgStatus: "Invalid or expired refresh token" });
    }

    // 1. Validar que el token exista en la base de datos de sesiones
    const storedToken = await refreshTokensModel.findOne({
      username: payload.user.username,
      token: refreshToken
    });

    if (!storedToken) {
      return res.status(403).json({ status: false, msgStatus: "Token revoked or session ended" });
    }

    // 2. BUSCAR LOS DATOS ACTUALIZADOS DEL USUARIO
    // Esto es vital para que si el usuario ganó créditos o cambió de rol, el front lo sepa
    const user = await usersModel.findById(payload.user._id);

    if (!user) {
      return res.status(404).json({ status: false, msgStatus: "User no longer exists" });
    }

    // 3. Generar el nuevo Access Token
    const newBody = { _id: user._id, username: user.username };
    const newAccessToken = jwt.sign({ user: newBody }, JWT_SECRET, {
      expiresIn: '30m'
    });

    // 4. Configurar la nueva Cookie
    res.cookie('accessToken', newAccessToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'None',
      maxAge: 30 * 60 * 1000
    });

    // 5. Responder con los datos completos (Igual que en el Login)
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
    const refreshToken = req.cookies.refreshToken;

    if (refreshToken) {
      await refreshTokensModel.deleteOne({ token: refreshToken });
    }

    res.clearCookie('accessToken', {
      httpOnly: true,
      secure: true,
      sameSite: 'None'
    });

    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure: true,
      sameSite: 'None'
    });

    return res.status(200).json({ status: true, msgStatus: "Logged out successfully" });
  } catch (err) {
    console.error("Logout Error:", err);
    return res.status(500).json({ status: false, msgStatus: "Error during logout" });
  }
});

export default router;