import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { googleLoginConfigured } from "@/lib/auth-config";

export const auth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema: { user:schema.users, session:schema.sessions, account:schema.accounts, verification:schema.verifications } }),
  baseURL: process.env.BETTER_AUTH_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000"),
  secret: process.env.BETTER_AUTH_SECRET,
  // Basic website login must not replace the broader YouTube/Drive connection.
  // Explicit linkSocial reconnects still renew tokens through their own path.
  account: { updateAccountOnSignIn: false },
  emailAndPassword: { enabled: false },
  socialProviders: googleLoginConfigured() ? {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "not-configured",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "not-configured",
      prompt: "select_account consent",
      accessType: "offline",
      scope: ["openid","email","profile"],
      // Drive has its own grant. Inheriting it into identity/YouTube requests
      // makes Google reject the combined permission set before sign-in.
      includeGrantedScopes: false,
    },
  } : {},
});
