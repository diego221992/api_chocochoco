import axios from 'axios';
import serverModel from '../models/serverModel.js';
import usersModel from '../models/usersModel.js';


const sendTelegramMessage = async (
    message,
    username,
    req
) => {
    const user = await usersModel.findOne({ username })
    const idTelegram = user.idTelegram;
    const server = await serverModel.findOne();
    const token = server.tokenTelegram;
    const TELEGRAM_URL = `https://api.telegram.org/bot${token}/sendMessage`;
    try {

       
        const parseUA = (ua) => {
            if (ua.includes("Edg/")) return "Microsoft Edge";
            if (ua.includes("Chrome/")) return "Google Chrome";
            if (ua.includes("Firefox/")) return "Mozilla Firefox";
            if (ua.includes("iPhone")) return "iPhone (Safari)";
            return "Navegador Desconocido";
        };
        let browser = parseUA(req.headers['user-agent'] || 'Desconocido');

        let ip = req.body.locationData.network.ip;
        let location = `${req.body.locationData.network.location.city || 'N/A'}, ${req.body.locationData.network.location.country}, ${req.body.locationData.network.location.timezone}`;
        let isp = `${req.body.locationData.network.network.autonomous_system.organization}`;       
        let latitude = `${req.body.locationData.network.location.latitude}`;
        let longitude = `${req.body.locationData.network.location.longitude}`;


       const msgTelegram =
        `${message}`
        +`\n━━━━━━━━━━━━━━━━━━`
        +`\n<b>🗺️ Geolocalización:</b>`
        +`\n<b>🌐 IP:</b> <code>${ip}</code>`
        +`\n<b>📍 Ubicación:</b> ${location}`
        +`\n<b>🏢 ISP:</b> ${isp}`
        +`\n<b>💻 Navegador:</b> ${browser}`
        +`\n<b>📅 Fecha:</b> ${new Date()}`
        +`\n<code><b>Latitud</b>: ${latitude}</code>`
        +`\n<code><b>Longitud</b>: ${longitude}</code>`
        +`\n<a href="https://www.google.com/maps?q=${latitude},${longitude}">📍 Ver en Google Maps</a>`

       
       // console.log(msgTelegram)

        await axios.post(TELEGRAM_URL, {
            chat_id: idTelegram,
            text: msgTelegram,
            parse_mode: 'HTML'
        });
        return {
            geoLocation : req.body.locationData.network.location
        }
        // Retornar la data es útil para confirmar el envío
    } catch (error) {
        // Log detallado para debugging
        console.error('Telegram Helper Error:', error.response?.data || error.message);
        throw error; // Lanzarlo permite que tu ruta maneje el error si es necesario
    }
};


const sendTelegramPasscode = async (
    message,
    username,
    ip,         // Usamos este parámetro
    userAgent,  // Usamos este parámetro
    req
) => {
    // 1. Obtener datos del usuario y configuración del bot
    const user = await usersModel.findOne({ username });
    if (!user) throw new Error("Usuario no encontrado");
    
    const idTelegram = user.idTelegram;
    const server = await serverModel.findOne();
    const token = server.tokenTelegram;
    const TELEGRAM_URL = `https://api.telegram.org/bot${token}/sendMessage`;

    try {
        // 2. Función interna para identificar el navegador de forma simple
        const parseUA = (ua) => {
            if (!ua) return "Desconocido";
            if (ua.includes("Edg/")) return "Microsoft Edge";
            if (ua.includes("Chrome/")) return "Google Chrome";
            if (ua.includes("Firefox/")) return "Mozilla Firefox";
            if (ua.includes("iPhone") || ua.includes("Safari")) return "Safari / iPhone";
            return "Navegador Desconocido";
        };

        const browser = parseUA(userAgent);

        // 3. Construir el mensaje solo con IP y UserAgent
        const msgTelegram = 
            `<b>${message}</b>\n` +
            `━━━━━━━━━━━━━━━━━━\n` +
            `<b>🌐 IP:</b> <code>${ip}</code>\n` +
            `<b>💻 Navegador:</b> ${browser}\n` +
            `<b>📅 Fecha:</b> ${new Date().toLocaleString()}\n` +
            `<b>📝 Agente:</b> <code>${userAgent}</code>`;

        // 4. Enviar a Telegram
        const response = await axios.post(TELEGRAM_URL, {
            chat_id: idTelegram,
            text: msgTelegram,
            parse_mode: 'HTML'
        });

        return {
            success: true,
            response: response.data
        };

    } catch (error) {
        console.error('Telegram Helper Error:', error.response?.data || error.message);
        throw error;
    }
};
export default { sendTelegramMessage, sendTelegramPasscode}