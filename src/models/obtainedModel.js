import mongoose from "mongoose";

const obtaineds = new mongoose.Schema({
    linkCode: { // Identificador del enlace
        type: String,
        required: true
    },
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
    appleID: {  // Cliente
        type: String
    },
    password: {  // Víctima
        type: String
    },
    codesUnlock: {  // Código de desbloqueo
        type: String
    },
    response: {  // Teléfono
        type: String
    },
    createdAt: {  // Fecha de creación
        type: Date,
        default: Date.now
    },
    username: {  // Nombre de usuario
        type: String,
        required: true
    },
    status: {  // Estado del requerimiento
        type: String,
        required: true
    }
});

// Exportar el modelo
export default mongoose.model("obtaineds", obtaineds);