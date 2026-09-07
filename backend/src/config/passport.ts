import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { prisma } from "./prisma";
import { env } from "./env";

passport.serializeUser((user: Express.User, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id: string, done) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
    });

    if (!user) {
      return done(null, false);
    }

    done(null, {
      id: user.id,
      googleId: user.googleId,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
    });
  } catch (err) {
    done(err as Error);
  }
});

if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
  console.error("[auth] Google OAuth credentials are missing.");
} else {
  passport.use(
    new GoogleStrategy(
      {
        clientID: env.GOOGLE_CLIENT_ID,
        clientSecret: env.GOOGLE_CLIENT_SECRET,
        callbackURL:
          env.GOOGLE_CALLBACK_URL ||
          "http://localhost:5000/api/auth/google/callback",
      },

      async (_accessToken, _refreshToken, profile, done) => {
        try {
          const email = profile.emails?.[0]?.value;

          if (!email) {
            return done(
              new Error("Google did not return an email address")
            );
          }

          const avatarUrl =
            profile.photos?.[0]?.value ?? null;

          const user = await prisma.user.upsert({
            where: {
              googleId: profile.id,
            },

            update: {
              name: profile.displayName,
              email,
              avatarUrl,
            },

            create: {
              googleId: profile.id,
              name: profile.displayName,
              email,
              avatarUrl,
            },
          });

          return done(null, {
            id: user.id,
            googleId: user.googleId,
            name: user.name,
            email: user.email,
            avatarUrl: user.avatarUrl,
          });
        } catch (err) {
          console.error("[auth] Google user creation failed:", err);
          return done(err as Error);
        }
      }
    )
  );

  console.log("[auth] Google OAuth strategy registered");
}

export default passport;