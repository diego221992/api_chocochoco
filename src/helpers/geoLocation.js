import axios from 'axios';

const getClientData = async (req) => {
    try {
        // 1. Detectar la IP real del cliente
        // Priorizamos 'x-forwarded-for' por si hay proxies (Cloudflare, Nginx, etc.)
        const forwarded = req.headers['x-forwarded-for'];
        
        // Si hay varios proxies, 'x-forwarded-for' devuelve una lista; tomamos el primero
        const clientIp = forwarded 
            ? forwarded.split(',')[0].trim() 
            : req.socket.remoteAddress;

        const userAgent = req.headers['user-agent'] || 'Desconocido';

        return {
            userAgent: userAgent,
            detectedIp: clientIp // Añadimos esto para verificar qué IP detectó el servidor
        };
    } catch (e) {
        return {
            ip: '127.0.0.1',
            userAgent: req.headers['user-agent'] || 'Desconocido',
            error: "No se pudo obtener geolocalización"
        };
    }
};

export default { getClientData };