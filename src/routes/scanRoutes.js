import express from "express";
import { scanController } from "../controllers/scanController.js";
import { authMiddleware } from "../middleware/authmiddleware.js";
import multer from "multer";

const router = express.Router();

const upload = multer({
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

router.post("/analyze", authMiddleware,upload.single("file"), scanController);

export default router;
