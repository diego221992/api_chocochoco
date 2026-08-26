import mongoose from "mongoose";

const server = new mongoose.Schema({
  description: {
    type: String,
    required: true
  },
  url: {
    type: String,
    required: true
  },
  urlAutoremove: {
    type: String,
    required: true
  },
  tokenTelegram: {
    type: String,
    required: true
  },
   emailServer: {
    type: String,
    required: true
  }
});

// Exportar el modelo
export default mongoose.model("server", server);