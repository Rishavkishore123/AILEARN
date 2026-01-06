import express from 'express';
import config from 'dotenv';
import { connectDB, disconnectDB } from './config/db.js';
import authRoutes from "./routes/authRoutes.js";

// Database connection
connectDB();

const app = express();

// Body parsing middlwares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/auth", authRoutes);




const PORT=process.env.PORT || 5001;
app.listen(PORT,()=>{
    console.log(`Server running on http://localhost:${PORT}`)
})