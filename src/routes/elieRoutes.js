import express from "express";
import { chatController } from "../controllers/elieController.js";
import { authMiddleware } from "../middleware/authmiddleware.js";

const router = express.Router();

router.post("/chat",authMiddleware, chatController);

export default router;
