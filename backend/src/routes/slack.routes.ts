import { Router } from "express";
import { ensureAuthenticated } from "../middleware/auth.middleware";
import { callback, connect, disconnect, status } from "../controllers/slack.controller";

const router = Router();

router.get("/connect", ensureAuthenticated, connect);
router.get("/callback", ensureAuthenticated, callback);
router.get("/status", ensureAuthenticated, status);
router.post("/disconnect", ensureAuthenticated, disconnect);

export default router;