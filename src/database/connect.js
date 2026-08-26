import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const user = "leonardoromero221992_db_user";
    const pass = "Lx7fEs6YaQwVG9gU"; // <--- Reemplaza con tu contraseña de Atlas
    const dbName = "unlock_server"; // Nombre de tu base de datos
    
    // URI para MongoDB Atlas con la base de datos incluida antes de los query params
    const uri = `mongodb+srv://${user}:${pass}@cluster0.jahywn5.mongodb.net/${dbName}?retryWrites=true&w=majority&appName=Cluster0`;
    
    const conn = await mongoose.connect(uri);
    
    console.log(`✅ MongoDB Atlas conectado: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Error de conexión: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;