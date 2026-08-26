import mongoose from "mongoose";

const domains = new mongoose.Schema({
    domain: { // Identificador del enlace
        type: String,
        required: true,
        unique : true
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
export default mongoose.model("domains", domains);