import route from "express";
import {agentHealth, agentVercel, agentConversation, agentConversationDetail, agentConversationCreate} from "../controllers/agent.controller.js";

const router = route();

router.get("/health", agentHealth);

router.post("/vercel", agentVercel);
router.get("/conversation", agentConversation);
router.post("/conversationDetail", agentConversationDetail);
router.post("/create", agentConversationCreate);

export default router;