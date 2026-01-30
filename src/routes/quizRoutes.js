import express from "express";
import { generateQuizController } from "../controllers/quizController.js";
import { authMiddleware } from "../middleware/authmiddleware.js";

const router = express.Router();

router.post("/generate",authMiddleware, generateQuizController);

export default router;
