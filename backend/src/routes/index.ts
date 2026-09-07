import { Router } from "express";
import authRoutes from "./auth.routes";
import emailRoutes from "./email.routes";
import slackRoutes from "./slack.routes";
import senderRoutes from "./sender.routes";

const router = Router();

router.get("/health", (_req, res) => res.json({ status: "ok" }));
router.use("/auth", authRoutes);
router.use("/emails", emailRoutes);
router.use("/slack", slackRoutes);
router.use("/senders", senderRoutes);

export default router;