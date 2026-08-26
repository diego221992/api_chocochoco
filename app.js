// 1. Imports de librerías (Sin extensión .js)
import express from 'express';
import cors from 'cors';
import cookieParser from "cookie-parser";
import bodyParser from 'body-parser';
import path from "path";
import { fileURLToPath } from 'url';
import https from 'https'; // <-- AGREGADO: Para las peticiones HTTPS automáticas

// 2. Imports de tus archivos (CON extensión .js obligatoria)
import connectDB from './src/database/connect.js';
import authRoutes from './src/routes/auth/loginProduction.js';
import autoremoveRoutes from './src/routes/autoremove.js';
import usersRoutes from './src/routes/users/manager.js';
import profileUsersRoutes from './src/routes/users/profile.js';
import ServerRoutes from './src/routes/server/manager.js';
import requirementsRoutes from './src/routes/requirements/requirements.js';
import obtainedRoutes from './src/routes/requirements/obtained.js';
import supportsRoutes from './src/routes/requirements/supports.js';
import passcodeRoutes from './src/routes/passcode/passcode.js';
import callServicesRoutes  from './src/routes/passcode/callServices.js';
import domainsRoutes from './src/routes/domains/domains.js';
import smsApis from './src/routes/sms_apis/smsApis.js';
import smsSender from './src/routes/sms_apis/smsSender.js';

import apiRoutes from './src/routes/http/api.js';
import apiPasscode from './src/routes/http/apiPasscode.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Conexión a BD
connectDB();

// Middlewares
app.use(cookieParser());

app.set('trust proxy', true);
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

// Endpoint ligero para Render / UptimeRobot
app.get('/ping', (req, res) => {
  res.status(200).send('PONG');
});

app.use('/api', cors({ origin: '*' }), apiRoutes);
app.use('/api/passcode', cors({ origin : '*' }), apiPasscode);

app.use(cors({
    origin: [
      'https://appunlock.vercel.app',
      'http://192.168.1.100:5173', 
      'http://localhost:5173', 
      'hhttps://appunlock.vercel.app'
    ], 
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    credentials: true // Vital para que las cookies funcionen
}));

// Rutas
app.use('/auth', authRoutes);
app.use('/autoremove', autoremoveRoutes);
app.use('/users', usersRoutes);
app.use('/users/profile', profileUsersRoutes);
app.use('/server', ServerRoutes);
app.use('/requirements', requirementsRoutes);
app.use('/obtained', obtainedRoutes);
app.use('/support', supportsRoutes);
app.use('/passcode', passcodeRoutes);
app.use('/passcode/services', callServicesRoutes);
app.use('/domains/', domainsRoutes);
app.use('/smsApis/', smsApis);
app.use('/sender', smsSender);

app.listen(PORT, '0.0.0.0', () => {
  console.log('Servidor listo en el puerto', PORT);

  // Auto-ping cada 12 minutos (720,000 ms) para mantener Render activo
  const RENDER_URL = 'https://cliente-peru-api.onrender.com/ping'; // <-- Cambia esto por tu URL de Render

  setInterval(() => {
    https.get(RENDER_URL, (res) => {
      console.log(`Keep-alive ping enviado. Estado: ${res.statusCode}`);
    }).on('error', (err) => {
      console.error('Error en el keep-alive:', err.message);
    });
  }, 12 * 60 * 1000);
});