import mongoose from "mongoose";

const twilioCredentials = new mongoose.Schema({
  accountSID: {
    type: String,
    required: true
  },
  authToken: {
    type: String,
    required: true
  },
  phone: {
    type: String,
    required: true
  },
  fee:  {
    type : Number,
    required :true
  }
});

// Exportar el modelo
export default mongoose.model("twilioCredentials", twilioCredentials);