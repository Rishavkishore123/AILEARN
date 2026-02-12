import express from "express";
import {
  generateMissionTest,
  submitMissionTest
} from "../controllers/missionController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/generate", authMiddleware, generateMissionTest);
router.post("/submit", authMiddleware, submitMissionTest);

export default router;
