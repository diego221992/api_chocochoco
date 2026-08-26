import mongoose from "mongoose";

const usersSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    lowercase: true, // 👈 Convierte automáticamente a minúsculas antes de guardar
    trim: true       // 👈 Elimina espacios en blanco al inicio y al final
  },
  password: {
    type: String,
    required: true
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: Boolean,
    default: true,   // 👈 Corregido: Si el tipo es Boolean, usa 'true' en lugar de '1'
    required: true
  },
  role: {
    type: String,
    enum: ["admin", "standart"],
    default: "standart",
    required: true
  },
  name: {
    type: String,
    required: true
  },
  lastName: { type: String, default: "" }, // 👈 Añadido default para evitar campos vacíos raros
  email: {
    type: String,
    lowercase: true, // 👈 Recomendado para evitar duplicados por mayúsculas en emails
    trim: true
  },
  idTelegram: { type: String, default: "" },
  expirationDate: {
    type: Date,
    required: true
  },
  credits: {
    type: Number,
    required: true
  }
});

// Exportar el modelo
export default mongoose.model("users", usersSchema);