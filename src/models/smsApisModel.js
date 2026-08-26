import mongoose from "mongoose";

const smsApis = new mongoose.Schema({
  idApi: {
    type: String,
    required: true,
    unique: true
  },
  name: {
    type: String,
    required: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  sender : {
    type: String
  },
  urlApi: {
    type: String,
    required: true,
  },
  fee:  {
    type : Number,
    required :true
  }
});

// Exportar el modelo
export default mongoose.model("smsApis", smsApis);