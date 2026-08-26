import mongoose from "mongoose";

const bloquedIps = new mongoose.Schema({
    ip: { // IP recibida
        type: String,
        required: true
    },
    details:{ //Detalles
       type: String
    },
    status: {
        type : Boolean,
        required : true
    },
    createdAt: {  // Fecha de creación
        type: Date,
        default: Date.now
    },
    updateAt: {
        type: Date,
        default: Date.now
    },
    username: {  // Nombre de usuario
        type: String,
        required: true
    }
});

// Exportar el modelo
export default mongoose.model("bloquedIps", bloquedIps);