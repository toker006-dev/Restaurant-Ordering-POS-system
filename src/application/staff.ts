import { z } from "zod";
import type { Database, Transaction } from "../db/client";
import { staffAccounts } from "../db/schema";
import { hashPassword } from "./passwords";
import type { Role } from "./values";

/** Usernames are the same whatever case they are typed in. */
export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,64}$/);

export const newPassword = z.string().min(8).max(200);

/** Adds a staff account, unless the username is taken. The details must already be checked. */
export async function insertStaff(
  db: Database | Transaction,
  account: { restaurantId: string; username: string; password: string; role: Role },
) {
  const { password, ...rest } = account;
  const [added] = await db
    .insert(staffAccounts)
    .values({ ...rest, passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: staffAccounts.username })
    .returning({ id: staffAccounts.id });
  return added ?? null;
}
