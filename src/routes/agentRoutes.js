import express from "express";
import { generateStudyPlan } from "../controllers/agentController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/studyplan/generate", authMiddleware, generateStudyPlan);

export default router;
