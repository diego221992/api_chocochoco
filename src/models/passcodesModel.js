import mongoose from "mongoose";

const passcodes = new mongoose.Schema({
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
        required: false,
        unique : true,
    },
    device: {  // Dispositivo
        type: String,
        required: true
    },
    status: {  // Estado del requerimiento
        type: Boolean,
        required: true
    },
    linkCode: { // Identificador del enlace
        type: String,
        required: false
    },
    createdAt: {  // Fecha de creación
        type: Date,
        default: Date.now
    },
    username: {  // Nombre de usuario
        type: String,
        required: true
    }
})

export default mongoose.model("passcodes", passcodes);