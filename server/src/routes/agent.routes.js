import route from "express";
import {agentHealth, agentChat, agentVercel, agentConversation, agentConversationDetail} from "../controllers/agent.controller.js";

const router = route();

router.get("/health", agentHealth);
router.post("/chat", agentChat);

router.post("/vercel", agentVercel);
router.get("/conversation", agentConversation);
router.post("/conversationDetail", agentConversationDetail)

export default router;