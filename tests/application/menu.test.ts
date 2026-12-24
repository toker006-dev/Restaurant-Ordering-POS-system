import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { createApplication, type Application } from "../../src/application";
import { loadSampleRestaurant } from "../../src/sample/load-sample-restaurant";
import { SAMPLE_PASSWORD } from "../../src/sample/sample-menu";
import { clockAt, db, openRestaurant } from "./support";

async function readMenu(app: Application, token: string) {
  const result = await app.getMenu(token);
  if (!result.ok) throw new Error(`Menu refused: ${result.reason}`);
  return result.menu;
}

describe("the menu", () => {
  test("shows a Restaurant's own dishes, grouped by category", async () => {
    await openRestaurant();
    const { app, cashier, laap, water } = await openRestaurant();

    expect(await readMenu(app, cashier)).toEqual([
      {
        id: expect.any(String),
        nameLo: "ອາຫານ",
        nameEn: "Food",
        dishes: [{ id: laap.id, nameLo: "ລາບໄກ່", nameEn: "Chicken laap", priceKip: 45_000 }],
      },
      {
        id: expect.any(String),
        nameLo: "ເຄື່ອງດື່ມ",
        nameEn: "Drinks",
        dishes: [{ id: water.id, nameLo: "ນ້ຳດື່ມ", nameEn: null, priceKip: 5_000 }],
      },
    ]);
  });
});

describe("the sample Restaurant", () => {
  test("has a menu and staff logins, and loading it again changes nothing", async () => {
    const app = createApplication({ db, clock: clockAt("2026-03-10T12:00:00+07:00") });
    const slug = `sample-${randomUUID()}`;
    const logIn = async (role: string) => {
      const result = await app.logIn({ username: `${slug}-${role}`, password: SAMPLE_PASSWORD });
      if (!result.ok) throw new Error(`The sample ${role} could not log in`);
      return result.session.token;
    };

    await loadSampleRestaurant(db, slug);
    const owner = await app.getLoggedInStaff(await logIn("owner"));
    const cashierToken = await logIn("cashier");
    const cashier = await app.getLoggedInStaff(cashierToken);
    const menu = await readMenu(app, cashierToken);

    expect([owner!.role, cashier!.role]).toEqual(["owner", "cashier"]);
    expect(cashier!.restaurant).toEqual(owner!.restaurant);
    expect(menu.length).toBeGreaterThanOrEqual(3);
    expect(menu.every((category) => category.dishes.length > 0)).toBe(true);

    await loadSampleRestaurant(db, slug);
    expect(await app.getLoggedInStaff(await logIn("cashier"))).toEqual(cashier);
    expect(await readMenu(app, cashierToken)).toEqual(menu);
  });
});
