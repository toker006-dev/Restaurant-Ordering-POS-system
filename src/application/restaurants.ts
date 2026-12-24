import { TransactionRollbackError } from "drizzle-orm";
import { z } from "zod";
import { restaurants } from "../db/schema";
import { SAMPLE_RESTAURANT_SLUG } from "../sample/sample-menu";
import type { Dependencies } from "./index";
import { insertStaff, newPassword, username } from "./staff";

const newRestaurant = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .max(64),
  nameLo: z.string().trim().min(1).max(100),
  nameEn: z
    .string()
    .trim()
    .max(100)
    .nullish()
    .transform((name) => name || null),
  ownerUsername: username,
  ownerPassword: newPassword,
});

export type NewRestaurant = z.input<typeof newRestaurant>;
export type CreateRestaurantResult =
  | { ok: true }
  | { ok: false; reason: "invalid-details"; fields: (keyof NewRestaurant)[] }
  | { ok: false; reason: "slug-taken" | "username-taken" };

const isSampleName = (name: string) =>
  name === SAMPLE_RESTAURANT_SLUG || name.startsWith(`${SAMPLE_RESTAURANT_SLUG}-`);

/**
 * For the developer only: there is no public sign-up (ADR-0001), so no page
 * calls this.
 */
export async function createRestaurant(
  { db }: Dependencies,
  details: NewRestaurant,
): Promise<CreateRestaurantResult> {
  const checked = newRestaurant.safeParse(details);
  if (!checked.success) {
    const fields = checked.error.issues.map((issue) => issue.path[0] as keyof NewRestaurant);
    return { ok: false, reason: "invalid-details", fields };
  }
  const { slug, nameLo, nameEn, ownerUsername, ownerPassword } = checked.data;

  // The sample Restaurant's password is public, and loading it adds logins to
  // the Restaurant with its slug. A real one must never be mistaken for it.
  if (isSampleName(slug)) return { ok: false, reason: "slug-taken" };
  if (isSampleName(ownerUsername)) return { ok: false, reason: "username-taken" };

  let reason: "slug-taken" | "username-taken" = "slug-taken";
  try {
    await db.transaction(async (tx) => {
      const [restaurant] = await tx
        .insert(restaurants)
        .values({ slug, nameLo, nameEn })
        .onConflictDoNothing({ target: restaurants.slug })
        .returning({ id: restaurants.id });
      if (!restaurant) tx.rollback();

      reason = "username-taken";
      const owner = await insertStaff(tx, {
        restaurantId: restaurant!.id,
        username: ownerUsername,
        password: ownerPassword,
        role: "owner",
      });
      // A Restaurant without an Owner would be of no use, so neither is kept.
      if (!owner) tx.rollback();
    });
  } catch (error) {
    if (error instanceof TransactionRollbackError) return { ok: false, reason };
    throw error;
  }
  return { ok: true };
}
