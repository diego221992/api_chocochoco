import mongoose from "mongoose";

const refreshTokens = new mongoose.Schema({
    session_id: { 
        type: String,
        required: true,
        index: true // Indexar para búsquedas rápidas por sesión
    },
    token: { 
        type: String,
        required: true,
        unique: true // Evita duplicados
    },
    username: { 
        type: String,
        required: true
    },
    createdAt: { 
        type: Date,
        default: Date.now
    },
    expiresAt: {
        type: Date,
        required: true
    }
});

// ÍNDICE TTL: Borra el documento automáticamente cuando 'expiresAt' se alcanza.
refreshTokens.index({ "expiresAt": 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("refreshTokens", refreshTokens);