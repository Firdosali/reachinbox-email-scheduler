import { Router } from "express";
import { ensureAuthenticated } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import { createSenderSchema } from "../utils/validators";
import { createSender, listSenders } from "../controllers/sender.controller";

const router = Router();

router.use(ensureAuthenticated);

router.get("/", listSenders);
router.post("/", validate(createSenderSchema), createSender);

export default router;