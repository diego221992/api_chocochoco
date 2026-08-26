import mongoose from "mongoose";

const supports = new mongoose.Schema({  
    domain: {  // Dominio
        type: String,
        required: true,
        unique : true
    },
    status: {  // true (activo) - false (desactivado)
        type: Boolean,
        required: true
    },
    codeUnlock : {
        type : String,
        default : "none"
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
export default mongoose.model("supports", supports);