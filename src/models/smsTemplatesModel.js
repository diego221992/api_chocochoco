import mongoose from "mongoose";

const smsTemplates = new mongoose.Schema({  
    name: {  // Dominio
        type: String,
        required: true,
        unique : true
    },
    description: {  // Dominio
        type: String,
        required: true,
    },
    createdAt: {  // Fecha de creación
        type: Date,
        default: Date.now
    }
});

// Exportar el modelo
export default mongoose.model("smsTemplates", smsTemplates);