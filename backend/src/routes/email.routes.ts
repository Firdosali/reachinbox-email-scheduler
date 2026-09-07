import { Router } from "express";
import { ensureAuthenticated } from "../middleware/auth.middleware";
import { validate } from "../middleware/validate.middleware";
import {
  listEmailsQuerySchema,
  scheduleEmailSchema,
  searchQuerySchema,
} from "../utils/validators";
import { getOne, getScheduled, getSent, schedule, search } from "../controllers/email.controller";

const router = Router();

router.use(ensureAuthenticated);

router.post("/schedule", validate(scheduleEmailSchema), schedule);
router.get("/scheduled", validate(listEmailsQuerySchema, "query"), getScheduled);
router.get("/sent", validate(listEmailsQuerySchema, "query"), getSent);
router.get("/search", validate(searchQuerySchema, "query"), search);
router.get("/:id", getOne);

export default router;