import route from "express";
import {agentHealth, agentChat, agentVercel} from "../controllers/agent.controller.js";

const router = route();

router.get("/health", agentHealth);
router.post("/chat", agentChat);

router.post("/vercel", agentVercel);

export default router;