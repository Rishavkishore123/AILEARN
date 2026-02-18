import express from "express";
import { chatController } from "../controllers/elieController.js";
import { getChatHistory } from "../controllers/elieController.js";
import { authMiddleware } from "../middleware/authmiddleware.js";

const router = express.Router();

router.post("/chat",authMiddleware, chatController);
router.get("/chatHistory/", authMiddleware, getChatHistory);


export default router;
