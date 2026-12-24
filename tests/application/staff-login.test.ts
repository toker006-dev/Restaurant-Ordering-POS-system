import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import { eq } from "drizzle-orm";
import { createApplication } from "../../src/application";
import { staffAccounts } from "../../src/db/schema";
import { clockAt, db, expectOrder, openRestaurant, PASSWORD, logIn } from "./support";

function newRestaurant() {
  const id = randomUUID().slice(0, 8);
  return {
    slug: `test-${id}`,
    nameLo: "ຮ້ານທົດສອບ",
    nameEn: "Test Restaurant",
    ownerUsername: `owner-${id}`,
    ownerPassword: "correct horse battery",
  };
}

const newApp = (at = "2026-03-10T12:00:00+07:00") => {
  const clock = clockAt(at);
  return { app: createApplication({ db, clock }), clock };
};

describe("logging in", () => {
  test("lets the first Owner of a new Restaurant work in it", async () => {
    const { app } = newApp();
    const details = newRestaurant();
    expect(await app.createRestaurant(details)).toEqual({ ok: true });

    const result = await app.logIn({
      username: details.ownerUsername,
      password: details.ownerPassword,
    });
    if (!result.ok) throw new Error("Could not log in");

    expect(await app.getLoggedInStaff(result.session.token)).toEqual({
      id: expect.any(String),
      username: details.ownerUsername,
      role: "owner",
      restaurant: { id: expect.any(String), nameLo: "ຮ້ານທົດສອບ", nameEn: "Test Restaurant" },
    });
  });
});

describe("a login", () => {
  const wrongLogin = { ok: false, reason: "wrong-login" };

  test.each([
    ["a wrong password", { password: "not the password" }],
    ["an unknown username", { username: "nobody-here" }],
    ["no password", { password: undefined }],
  ])("is refused with %s", async (_, change) => {
    const { app, cashierUsername } = await openRestaurant();

    expect(
      await app.logIn({ username: cashierUsername, password: PASSWORD, ...change }),
    ).toEqual(wrongLogin);
  });

  test("accepts the username in any case, with spaces around it", async () => {
    const { app, cashierUsername } = await openRestaurant();

    const result = await app.logIn({
      username: ` ${cashierUsername.toUpperCase()} `,
      password: PASSWORD,
    });

    expect(result.ok).toBe(true);
  });

  test("ends when the staff member logs out, without ending their other logins", async () => {
    const { app, cashier, cashierUsername } = await openRestaurant();
    const elsewhere = await logIn(app, cashierUsername);

    await app.logOut(cashier);

    expect(await app.getLoggedInStaff(cashier)).toBeNull();
    expect(await app.getMenu(cashier)).toEqual({ ok: false, reason: "not-logged-in" });
    expect(await app.getLoggedInStaff(elsewhere)).not.toBeNull();
  });

  test("ends by itself after 7 days", async () => {
    const { app, clock, cashier } = await openRestaurant({ at: "2026-03-10T12:00:00+07:00" });

    clock.moveTo("2026-03-17T11:59:59+07:00");
    expect(await app.getLoggedInStaff(cashier)).not.toBeNull();

    clock.moveTo("2026-03-17T12:00:00+07:00");
    expect(await app.getLoggedInStaff(cashier)).toBeNull();
  });
});

describe("roles", () => {
  test("let an Owner do everything a Cashier can, but not the other way round", async () => {
    const { app, owner, cashier } = await openRestaurant();

    expect(await app.authorize(owner, "owner")).toMatchObject({ ok: true });
    expect(await app.authorize(owner, "cashier")).toMatchObject({ ok: true });
    expect(await app.authorize(cashier, "cashier")).toMatchObject({ ok: true });
    expect(await app.authorize(cashier, "owner")).toEqual({ ok: false, reason: "not-allowed" });
    expect(await app.authorize(undefined, "cashier")).toEqual({
      ok: false,
      reason: "not-logged-in",
    });
  });
});

describe("creating a Restaurant", () => {
  test("stores the Owner's password only as a hash, different for each account", async () => {
    const { app } = newApp();
    const [first, second] = [newRestaurant(), newRestaurant()];
    await app.createRestaurant(first);
    await app.createRestaurant(second);

    const hashOf = async (username: string) => {
      const [account] = await db.select().from(staffAccounts).where(eq(staffAccounts.username, username));
      return account!.passwordHash;
    };
    const hashes = [await hashOf(first.ownerUsername), await hashOf(second.ownerUsername)];

    expect(hashes[0]).toMatch(/^scrypt\$/);
    expect(hashes[0]).not.toContain(first.ownerPassword);
    expect(hashes[0]).not.toBe(hashes[1]);
  });

  test("is refused when the slug or username is taken, keeping no half of it", async () => {
    const { app } = newApp();
    const details = newRestaurant();
    await app.createRestaurant(details);
    const other = newRestaurant();

    expect(await app.createRestaurant({ ...other, slug: details.slug })).toEqual({
      ok: false,
      reason: "slug-taken",
    });
    expect(
      await app.createRestaurant({ ...other, ownerUsername: details.ownerUsername }),
    ).toEqual({ ok: false, reason: "username-taken" });
    // Neither refusal left the slug or the username behind.
    expect(await app.createRestaurant(other)).toEqual({ ok: true });
  });

  test("is refused names kept for the sample Restaurant, whose password is public", async () => {
    const { app } = newApp();
    const details = newRestaurant();
    const id = details.slug;

    expect(await app.createRestaurant({ ...details, slug: `sample-${id}` })).toEqual({
      ok: false,
      reason: "slug-taken",
    });
    expect(await app.createRestaurant({ ...details, ownerUsername: `Sample-${id}` })).toEqual({
      ok: false,
      reason: "username-taken",
    });
  });

  test.each([
    ["slug", "No Spaces"],
    ["nameLo", " "],
    ["ownerUsername", "ab"],
    ["ownerPassword", "seven77"],
  ])("is refused with a bad %s", async (field, value) => {
    const { app } = newApp();

    expect(await app.createRestaurant({ ...newRestaurant(), [field]: value })).toEqual({
      ok: false,
      reason: "invalid-details",
      fields: [field],
    });
  });
});

describe("separate Restaurants", () => {
  const notLoggedIn = { ok: false, reason: "not-logged-in" };

  test.each([
    ["without logging in", undefined],
    ["with a made-up login", "made-up"],
  ])("nothing can be read or changed %s", async (_, token) => {
    const { app, laap } = await openRestaurant();
    const request = { diningOption: "eat_here", lines: [{ dishId: laap.id, quantity: 1 }] };

    expect(await app.getMenu(token)).toEqual(notLoggedIn);
    expect(await app.takeCounterOrder(token, request)).toEqual(notLoggedIn);
    expect(await app.getOrder(token, { orderId: randomUUID() })).toEqual(notLoggedIn);
  });

  test("an Order belongs to the Restaurant of whoever is logged in, whatever the page sends", async () => {
    const mine = await openRestaurant();
    const other = await openRestaurant();
    const tampered = {
      restaurantId: other.restaurantId,
      staffId: randomUUID(),
      diningOption: "eat_here",
      lines: [{ dishId: mine.laap.id, quantity: 1 }],
    };

    const order = expectOrder(await mine.app.takeCounterOrder(mine.cashier, tampered));

    expect(await mine.app.getOrder(mine.cashier, { orderId: order.id })).toMatchObject({
      ok: true,
      order: { takenBy: mine.cashierUsername },
    });
    expect(await other.app.getOrder(other.owner, { orderId: order.id })).toEqual({
      ok: false,
      reason: "order-not-found",
    });
  });

  test("an Owner can take a Counter Order too, and it is recorded under their name", async () => {
    const { app, owner, ownerUsername, laap } = await openRestaurant();

    const order = expectOrder(
      await app.takeCounterOrder(owner, {
        diningOption: "eat_here",
        lines: [{ dishId: laap.id, quantity: 1 }],
      }),
    );

    expect(order.takenBy).toBe(ownerUsername);
  });
});
