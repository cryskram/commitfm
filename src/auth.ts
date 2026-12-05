import "server-only";
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";
import { getToken } from "next-auth/jwt";
import { connection } from "next/server";

declare module "next-auth" {
  interface Session {
    login?: string;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [GitHub({ authorization: { params: { scope: "read:user" } } })],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  callbacks: {
    jwt({ token, account, profile }) {
      if (account && profile) {
        token.accessToken = account.access_token;
        token.login = String(profile.login ?? "").toLowerCase();
      }
      return token;
    },
    session({ session, token }) {
      session.login = typeof token.login === "string" ? token.login : undefined;
      return session;
    },
  },
});

export async function currentSession() {
  await connection();
  return auth();
}

export async function viewer(req: Request) {
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET,
    secureCookie: new URL(req.url).protocol === "https:",
  });
  if (!token || typeof token.login !== "string") return null;
  return {
    login: token.login,
    accessToken: typeof token.accessToken === "string" ? token.accessToken : undefined,
  };
}
