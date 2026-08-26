import mongoose from "mongoose";

const obtainedPasscode = new mongoose.Schema({
    phone : {
       type : String
    },
    status :{
        type : String
    },
    details: { type: String },
    method : {
        type : String
    },
    codeUnlock: { 
        type: String,
        required: true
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

export default mongoose.model("obtainedPasscodes", obtainedPasscode);