import "express-session";

declare global {
  namespace Express {
    interface User {
      id: string;
      googleId: string;
      name: string;
      email: string;
      avatarUrl: string | null;
    }
  }
}

declare module "express-session" {
  interface SessionData {
    slackOAuthState?: string;
  }
}

export {};
