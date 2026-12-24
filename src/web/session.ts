"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getApplication, getSessionToken, SESSION_COOKIE } from "./current";

export type LogInState = { username: string; wrong: boolean };

export async function logIn(_: LogInState, form: FormData): Promise<LogInState> {
  const username = String(form.get("username") ?? "");
  const app = getApplication();
  const result = await app.logIn({ username, password: form.get("password") });
  if (!result.ok) return { username, wrong: true };

  // Whoever used this browser before is logged out properly.
  await app.logOut(await getSessionToken());
  const { token, expiresAt } = result.session;
  (await cookies()).set(SESSION_COOKIE, token, {
    expires: expiresAt,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });
  redirect("/counter");
}

export async function logOut() {
  await getApplication().logOut(await getSessionToken());
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/login");
}
