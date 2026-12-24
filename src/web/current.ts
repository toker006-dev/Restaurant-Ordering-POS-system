import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createApplication, type Application } from "@/application";
import { connect } from "@/db/client";
import { requireSetting } from "@/db/settings";
import { DEFAULT_LANGUAGE, isLanguage, type Language } from "@/i18n";

/** The cookie holding a logged-in browser's token. */
export const SESSION_COOKIE = "session";

// Kept on globalThis so that reloading code in development reuses the same
// database connections instead of opening more each time.
const shared = globalThis as { application?: Application };

export function getApplication() {
  shared.application ??= createApplication({
    db: connect(requireSetting("DATABASE_URL")),
    clock: { now: () => new Date() },
  });
  return shared.application;
}

/** What every staff action takes, to know who is asking. */
export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

/** Who is logged in, or null. Looked up once for each page. */
export const getStaff = cache(async () =>
  getApplication().getLoggedInStaff(await getSessionToken()),
);

/**
 * For staff pages. Sends a visitor who isn't logged in to the login page, and
 * gives the others the token to pass to actions, which check it again.
 */
export async function requireStaff() {
  const staff = await getStaff();
  if (!staff) redirect("/login");
  return { staff, token: await getSessionToken() };
}

export async function getLanguage(): Promise<Language> {
  const chosen = (await cookies()).get("language")?.value;
  return isLanguage(chosen) ? chosen : DEFAULT_LANGUAGE;
}
