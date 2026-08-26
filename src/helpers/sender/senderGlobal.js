import axios from 'axios';
import https from 'https';

const sendSMS = async (apiConfig, api, phoneNumber, message) => {

    // 1. Definimos el mapa de configuraciones
    const API_MAP = {
        // #9 Sender Long/Code Mundial
        'senderGlobalLongUMundial': { senderId: 'Longlatinamerica', apiId: '9' },

        // #1 Sender Short/Code Semi Mundial | Claro Peru
        'senderShortSemiMudial': { senderId: 'Apple', apiId: '1' },

        // #6 Sender Short/Code Costa Rica [All Company's]
        'senderShortCostaRica': { senderId: 'info', apiId: '6' },

        // #10 Sender Short/Code El Salvador/Nicaragua
        'senderShortSalvadorNicaragua': { senderId: 'short', apiId: '10' },

        // #11 Sender Long/Code USA
        'senderLongCodeUsa': { senderId: 'usa2', apiId: '11' },

        // #18 Sender Long/Code Premiun Worldwide
        'senderLongPremiunWorldwide': { senderId: 'usa', apiId: '18' },

        // #19 Sender Apple Honduras/Guatemala [Claro Only]
        'SenderAppleHondurasGuatemala': { senderId: 'short', apiId: '19' }
    };

    // 2. Extraemos los valores o asignamos valores por defecto si no existe la clave
    const config = API_MAP[api] || { senderId: 'Longlatinamerica', apiId: '9' };

    const params = new URLSearchParams({
        envioApi: '',
        api_key: "R3ptT0C4FH",
        api_token: "f7HQoepgKo",
        sender_id: config.senderId, // Usamos el valor mapeado
        api_id: config.apiId,       // Usamos el valor mapeado
        number: phoneNumber,
        msj: message
    });

    const url = `https://senders-global.com/api/envioApi/?${params.toString()}`;

    const response = await axios.get(url, {
        httpsAgent: new https.Agent({ rejectUnauthorized: false })
    });

    return response.data;
}

export default { sendSMS };