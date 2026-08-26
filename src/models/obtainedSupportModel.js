import mongoose from "mongoose";

const obtainedSupport = new mongoose.Schema({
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
    },
    idProcess : {
        type : String,
        default : ""
    }
});

// Exportar el modelo
export default mongoose.model("obtainedSupports", obtainedSupport);