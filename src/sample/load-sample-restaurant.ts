import { eq } from "drizzle-orm";
import { insertStaff } from "../application/staff";
import { ROLES } from "../application/values";
import type { Database, Transaction } from "../db/client";
import { categories, dishes, restaurants } from "../db/schema";
import {
  SAMPLE_PASSWORD,
  SAMPLE_RESTAURANT_SLUG,
  sampleMenu,
  sampleRestaurant,
} from "./sample-menu";

/**
 * Adds the sample Restaurant, its menu and an Owner and a Cashier login, named
 * after the slug: "sample-owner" and "sample-cashier". Adds only what is missing.
 */
export async function loadSampleRestaurant(db: Database, slug = SAMPLE_RESTAURANT_SLUG) {
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(restaurants)
      .values({ slug, ...sampleRestaurant })
      .onConflictDoNothing({ target: restaurants.slug })
      .returning({ id: restaurants.id });
    const [restaurant] = created
      ? [created]
      : await tx.select({ id: restaurants.id }).from(restaurants).where(eq(restaurants.slug, slug));
    const restaurantId = restaurant!.id;

    if (created) await addMenu(tx, restaurantId);
    for (const role of ROLES) {
      const username = `${slug}-${role}`;
      await insertStaff(tx, { restaurantId, username, password: SAMPLE_PASSWORD, role });
    }
    return { added: Boolean(created) };
  });
}

async function addMenu(tx: Transaction, restaurantId: string) {
  for (const [position, { dishes: sampleDishes, ...names }] of sampleMenu.entries()) {
    const [category] = await tx
      .insert(categories)
      .values({ restaurantId, ...names, position })
      .returning();
    await tx.insert(dishes).values(
      sampleDishes.map((dish, dishPosition) => ({
        ...dish,
        restaurantId,
        categoryId: category!.id,
        position: dishPosition,
      })),
    );
  }
}
