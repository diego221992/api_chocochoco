import mongoose from "mongoose";

const requirements = new mongoose.Schema({
    customer: {  // Cliente
        type: String,
        required: true
    },
    victimName: {  // Víctima
        type: String,
        required: false
    },
    phone: {  // Teléfono
        type: String,
        required: false
    },
    email: {  // Correo electrónico
        type: String,
        required: false
    },
    device: {  // Dispositivo
        type: String,
        required: true
    },
    imeiDevice: {  // IMEI del dispositivo
        type: String,
        required: false
    },
    script: { //Tipo de script (iCloud, Google, etc.)
        type: String,
        required: true
    },
    unlockCode: {  // Código de desbloqueo
        type: String,
        required: true
    },
    linkCode: { // Identificador del enlace
        type: String,
        required: true,
        unique: true
    },
    domain : {  // Dominio
        type: String,
        required: true
    },
    status: {  // Estado del requerimiento
        type: Boolean,
        required: true
    },
    longitude: {  // Longitud
        type: String
    },
    latitude: {  // Latitud
        type: String
    },
    createdAt: {  // Fecha de creación
        type: Date,
        default: Date.now
    },
    username: {  // Nombre de usuario
        type: String,
        required: true
    }
});

// Exportar el modelo
export default mongoose.model("requirements", requirements);