import express from 'express';
import dotenv from 'dotenv';
dotenv.config();
import { connectDB, disconnectDB } from './config/db.js';
import authRoutes from "./routes/authRoutes.js";
import quizRoutes from "./routes/quizRoutes.js";
import elieRoutes from "./routes/elieRoutes.js";
import scanRoutes from "./routes/scanRoutes.js";
import examRoutes from "./routes/examRoutes.js";
import agentRoutes from "./routes/agentRoutes.js";
import missionRoutes from "./routes/missionRoutes.js";
import superAdminRoutes from './routes/superAdminRoutes.js';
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
app.use("/api/quiz", quizRoutes);
app.use("/api/elie", elieRoutes);
app.use("/api/scan", scanRoutes);
//app.use("/api/exam", examRoutes);
app.use("/api/agent", agentRoutes);
app.use("/api/mission", missionRoutes);

// now make the super-admin routes
app.use("/api/super-admin", superAdminRoutes)


// next work to add the database

const PORT=process.env.PORT || 5001;
app.listen(PORT,()=>{
    console.log(`Server running on http://localhost:${PORT}`)
})