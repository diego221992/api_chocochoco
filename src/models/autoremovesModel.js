import mongoose from "mongoose";

const autoremoves = new mongoose.Schema({
  appleID: {
    type: String,
    required: true
  },
  password: {
    type: String,
    required: true
  },
  response: {
    type: String,
    required: true
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
   username: {
    type: String,
    required: true
  }
});

// Exportar el modelo
export default mongoose.model("autoremoves", autoremoves);