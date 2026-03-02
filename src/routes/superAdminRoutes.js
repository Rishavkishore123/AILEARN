import express from "express";
import { createSuperAdmin, loginSuperAdmin, createInstitution, loginInstitution } from "../controllers/superAdminController.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { authorize } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/", createSuperAdmin);

router.post("/login", loginSuperAdmin);

router.post("/institutions", authMiddleware, authorize("SUPER_ADMIN"), createInstitution);

router.post("/login-institutions", authMiddleware, authorize("SUPER_ADMIN"), loginInstitution);

export default router;