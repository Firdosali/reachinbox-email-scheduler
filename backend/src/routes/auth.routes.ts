import { Router } from "express";
import passport from "../config/passport";
import { env } from "../config/env";
import { getMe, logout } from "../controllers/auth.controller";
import { ensureAuthenticated } from "../middleware/auth.middleware";

const router = Router();

router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    prompt: "select_account",
  })
);

router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: `${env.FRONTEND_URL}/login?error=google_auth_failed`,
    session: true,
  }),
  (_req, res) => {
    res.redirect(env.FRONTEND_URL);
  }
);

router.get("/me", getMe);

router.post("/logout", ensureAuthenticated, logout);

export default router;