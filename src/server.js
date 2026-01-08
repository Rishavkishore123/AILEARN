import express from 'express';
import config from 'dotenv';
import { connectDB, disconnectDB } from './config/db.js';
import authRoutes from "./routes/authRoutes.js";
import cors from "cors";


// Database connection
connectDB();
const app = express();

app.use(cors({
  origin: "http://localhost:8100", // Ionic default
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));



// Body parsing middlwares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// api
app.use("/auth", authRoutes);




const PORT=process.env.PORT || 5001;
app.listen(PORT,()=>{
    console.log(`Server running on http://localhost:${PORT}`)
})