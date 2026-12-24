import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll } from "vitest";
import { createApplication, type Application, type OrderResult } from "../../src/application";
import { hashPassword } from "../../src/application/passwords";
import { connect } from "../../src/db/client";
import { categories, dishes, restaurants, staffAccounts } from "../../src/db/schema";
import { loadEnvFile, testDatabaseUrl } from "../../src/db/settings";

loadEnvFile();
export const db = connect(testDatabaseUrl());
afterAll(() => db.$client.end());

/** A clock the test moves by hand. Times are written with their UTC offset. */
export function clockAt(time: string) {
  let now = new Date(time);
  return {
    now: () => now,
    moveTo(next: string) {
      now = new Date(next);
    },
  };
}

export const PASSWORD = "correct horse battery";

export async function logIn(app: Application, username: string) {
  const result = await app.logIn({ username, password: PASSWORD });
  if (!result.ok) throw new Error(`Could not log in as ${username}`);
  return result.session.token;
}

/**
 * Each test gets its own new Restaurant, so tests never see each other's
 * Orders and can run in any order without the database being emptied.
 */
export async function openRestaurant({ at = "2026-03-10T12:00:00+07:00" } = {}) {
  const clock = clockAt(at);
  const app = createApplication({ db, clock });
  const id = randomUUID().slice(0, 13);
  const ownerUsername = `owner-${id}`;
  const cashierUsername = `cashier-${id}`;

  // Rows are added directly, with a hash that is quick to check. Creating a
  // Restaurant and hashing at full strength have their own tests.
  const [restaurant] = await db
    .insert(restaurants)
    .values({ slug: `test-${id}`, nameLo: "ຮ້ານທົດສອບ", nameEn: "Test Restaurant" })
    .returning();
  const restaurantId = restaurant!.id;
  const passwordHash = await hashPassword(PASSWORD, { N: 2, r: 8, p: 1 });
  await db.insert(staffAccounts).values([
    { restaurantId, username: ownerUsername, passwordHash, role: "owner" },
    { restaurantId, username: cashierUsername, passwordHash, role: "cashier" },
  ]);
  const owner = await logIn(app, ownerUsername);
  const cashier = await logIn(app, cashierUsername);

  const [food, drinks] = await db
    .insert(categories)
    .values([
      { restaurantId, nameLo: "ອາຫານ", nameEn: "Food", position: 1 },
      { restaurantId, nameLo: "ເຄື່ອງດື່ມ", nameEn: "Drinks", position: 2 },
    ])
    .returning();
  const [laap, water] = await db
    .insert(dishes)
    .values([
      { restaurantId, categoryId: food!.id, nameLo: "ລາບໄກ່", nameEn: "Chicken laap", priceKip: 45_000, position: 1 },
      { restaurantId, categoryId: drinks!.id, nameLo: "ນ້ຳດື່ມ", nameEn: null, priceKip: 5_000, position: 1 },
    ])
    .returning();

  return {
    app,
    clock,
    restaurantId,
    owner,
    cashier,
    ownerUsername,
    cashierUsername,
    laap: laap!,
    water: water!,
  };
}

/** Menu editing arrives in a later ticket, so tests change the dish directly. */
export async function editDish(dishId: string, change: { nameLo?: string; nameEn?: string; priceKip?: number }) {
  await db.update(dishes).set(change).where(eq(dishes.id, dishId));
}

export function expectOrder(result: OrderResult) {
  if (!result.ok) throw new Error(`Order refused: ${result.reason}`);
  return result.order;
}
