import { describe, expect, test } from "vitest";
import { expectOrder, openRestaurant } from "./support";

type OpenRestaurant = Awaited<ReturnType<typeof openRestaurant>>;

async function takeOrder({ app, cashier, laap }: OpenRestaurant) {
  const result = await app.takeCounterOrder(cashier, {
    diningOption: "eat_here",
    lines: [{ dishId: laap.id, quantity: 1 }],
  });
  return expectOrder(result).orderNumber;
}

describe("Order Numbers", () => {
  test("count up from 1", async () => {
    const restaurant = await openRestaurant();

    expect(await takeOrder(restaurant)).toBe(1);
    expect(await takeOrder(restaurant)).toBe(2);
    expect(await takeOrder(restaurant)).toBe(3);
  });

  test("restart at 1 at midnight, Laos time", async () => {
    const restaurant = await openRestaurant({ at: "2026-03-10T23:59:58+07:00" });
    expect(await takeOrder(restaurant)).toBe(1);

    restaurant.clock.moveTo("2026-03-10T23:59:59.999+07:00");
    expect(await takeOrder(restaurant)).toBe(2);

    restaurant.clock.moveTo("2026-03-11T00:00:00+07:00");
    expect(await takeOrder(restaurant)).toBe(1);
  });

  test("do not restart at midnight UTC, which is 7 in the morning in Laos", async () => {
    const restaurant = await openRestaurant({ at: "2026-03-10T06:59:59+07:00" });
    expect(await takeOrder(restaurant)).toBe(1);

    restaurant.clock.moveTo("2026-03-10T07:00:01+07:00");
    expect(await takeOrder(restaurant)).toBe(2);
  });

  test("are all different for Orders created at the same moment", async () => {
    const restaurant = await openRestaurant();

    const numbers = await Promise.all(Array.from({ length: 20 }, () => takeOrder(restaurant)));

    expect(numbers.toSorted((a, b) => a - b)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
    ]);
  });

  test("are counted separately for each Restaurant", async () => {
    const first = await openRestaurant();
    const second = await openRestaurant();

    expect(await takeOrder(first)).toBe(1);
    expect(await takeOrder(first)).toBe(2);
    expect(await takeOrder(second)).toBe(1);
  });
});
