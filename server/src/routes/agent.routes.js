import route from "express";
import {agentHealth, agentChat} from "../controllers/agent.controller.js";

const router = route();

router.get("/health", agentHealth);
router.post("/chat", agentChat);

export default router;