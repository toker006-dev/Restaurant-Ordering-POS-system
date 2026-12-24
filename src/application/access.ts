import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { z } from "zod";
import { restaurants, staffAccounts, staffSessions } from "../db/schema";
import type { Dependencies } from "./index";
import type { Restaurant } from "./menu";
import { hashPassword, passwordMatches } from "./passwords";
import { username } from "./staff";
import type { Role } from "./values";

/** Long enough that nobody is logged out in the middle of a shift. */
const SESSION_DAYS = 7;

export type LoggedInStaff = {
  id: string;
  username: string;
  role: Role;
  restaurant: Restaurant;
};

export type AccessRefusal = "not-logged-in" | "not-allowed";

export type LogInResult =
  | { ok: true; session: { token: string; expiresAt: Date } }
  | { ok: false; reason: "wrong-login" };

const login = z.object({ username, password: z.string().max(200) });

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// Checked against when there is no such username, so that the time taken doesn't
// show which usernames exist.
let unusedHash: Promise<string> | undefined;

export async function logIn(
  { db, clock }: Dependencies,
  request: { username?: unknown; password?: unknown },
): Promise<LogInResult> {
  const refused = { ok: false, reason: "wrong-login" } as const;
  const typed = login.safeParse(request);
  if (!typed.success) return refused;

  const [account] = await db.select().from(staffAccounts).where(eq(staffAccounts.username, typed.data.username));
  const hash = account?.passwordHash ?? (await (unusedHash ??= hashPassword("no such account")));
  if (!(await passwordMatches(typed.data.password, hash)) || !account) return refused;

  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(clock.now().getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(staffSessions).values({
    tokenHash: hashToken(token),
    restaurantId: account.restaurantId,
    staffId: account.id,
    expiresAt,
  });
  return { ok: true, session: { token, expiresAt } };
}

export async function logOut({ db }: Dependencies, token: string | undefined) {
  if (!token) return;
  await db.delete(staffSessions).where(eq(staffSessions.tokenHash, hashToken(token)));
}

/** Who the token belongs to, read afresh each time. */
export async function getLoggedInStaff(
  { db, clock }: Dependencies,
  token: string | undefined,
): Promise<LoggedInStaff | null> {
  if (!token) return null;

  const [found] = await db
    .select({
      id: staffAccounts.id,
      username: staffAccounts.username,
      role: staffAccounts.role,
      restaurant: { id: restaurants.id, nameLo: restaurants.nameLo, nameEn: restaurants.nameEn },
    })
    .from(staffSessions)
    .innerJoin(staffAccounts, eq(staffAccounts.id, staffSessions.staffId))
    .innerJoin(restaurants, eq(restaurants.id, staffAccounts.restaurantId))
    .where(
      and(
        eq(staffSessions.tokenHash, hashToken(token)),
        gt(staffSessions.expiresAt, clock.now()),
      ),
    );
  return found ?? null;
}

/** Whether the token's owner may do something that needs this role. */
export async function authorize(
  deps: Dependencies,
  token: string | undefined,
  needs: Role,
): Promise<{ ok: true; staff: LoggedInStaff } | { ok: false; reason: AccessRefusal }> {
  const found = await getLoggedInStaff(deps, token);
  if (!found) return { ok: false, reason: "not-logged-in" };
  // An Owner can do everything a Cashier can.
  if (needs === "owner" && found.role !== "owner") return { ok: false, reason: "not-allowed" };
  return { ok: true, staff: found };
}

/**
 * Makes an action that only staff with the role may use. Every staff action is
 * made with this. The action is told who is asking, so it takes the Restaurant
 * from the login and never from the request.
 */
export function staffAction<Args extends unknown[], Result>(
  needs: Role,
  action: (deps: Dependencies, staff: LoggedInStaff, ...args: Args) => Promise<Result>,
) {
  return async (deps: Dependencies, token: string | undefined, ...args: Args) => {
    const access = await authorize(deps, token, needs);
    return access.ok ? action(deps, access.staff, ...args) : access;
  };
}
