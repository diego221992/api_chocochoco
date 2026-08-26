import mongoose from "mongoose";
//mongosh -u admin -p --authenticationDatabase admin

const connectDB = async () => {
  try {
    // La nueva URL incluye: usuario:password@host:puerto/nombre_bd?authSource=admin
    const user = "lgdeveloper";
    const pass = "Server2026$."; // <--- Pon aquí tu contraseña real
    const dbName = "unlock_server";
    
    //const uri = `mongodb://${user}:${pass}@127.0.0.1:27017/${dbName}?authSource=admin`;
    //const uri =  `mongodb://127.0.0.1:27017/${dbName}`;
                     
    //const uri = `mongodb://lgdeveloper:Aymara1997$.@ac-ajramzx-shard-00-00.yqzdcit.mongodb.net:27017,ac-ajramzx-shard-00-01.yqzdcit.mongodb.net:27017,ac-ajramzx-shard-00-02.yqzdcit.mongodb.net:27017/?ssl=true&replicaSet=atlas-8qr5t6-shard-0&authSource=admin&appName=lgdeveloper`;
    const uri = 'mongodb+srv://admin:Server92$.@cluster0.yapjdob.mongodb.net/?appName=Cluster0'
    const conn = await mongoose.connect(uri);


    
    console.log(`✅ MongoDB Protegido conectado: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ Error de conexión: ${error.message}`);
    process.exit(1);
  }
};

export default connectDB;