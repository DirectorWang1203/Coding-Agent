import route from "express";
import agentRoutes from "./agent.routes.js";

const router = route();

router.use("/agent", agentRoutes);

export default router;