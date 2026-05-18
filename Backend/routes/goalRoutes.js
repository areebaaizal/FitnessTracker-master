import express from "express";
import protect from "../middleware/authMiddleware.js";
import { setGoal, getGoal, updateGoal } from "../controllers/goalController.js";

const router = express.Router();

router.post("/", protect, setGoal);
router.get("/", protect, getGoal);
router.patch("/", protect, updateGoal);

export default router;