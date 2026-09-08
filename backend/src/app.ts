import express from "express";
import cors from "cors";
import session from "express-session";
import RedisStore from "connect-redis";

import passport from "./config/passport";
import { env } from "./config/env";
import { redis } from "./config/redis";
import routes from "./routes/index";
import {
  errorHandler,
  notFoundHandler,
} from "./middleware/error.middleware";
import { buildBullBoardRouter } from "./queues/bullboard";
import { ensureAuthenticated } from "./middleware/auth.middleware";

const app = express();
app.set("trust proxy", 1);

app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "5mb" }));

app.use(
  session({
    store: new RedisStore({
      client: redis,
      prefix: "sess:",
    }),
    secret: env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: env.IS_PRODUCTION,
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  })
);

app.use(passport.initialize());
app.use(passport.session());

// Bull Board is admin tooling — require an authenticated session.
app.use(
  "/admin/queues",
  ensureAuthenticated,
  buildBullBoardRouter()
);

app.use("/api", routes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;