import { randomUUID } from "node:crypto";
import { describe, expect, test } from "vitest";
import type { Application } from "../../src/application";
import { editDish, expectOrder, openRestaurant } from "./support";

describe("taking a Counter Order", () => {
  test("creates an Order that can be read back for its Order Ticket", async () => {
    const { app, cashier, cashierUsername, laap, water } = await openRestaurant({
      at: "2026-03-10T12:34:00+07:00",
    });

    const order = expectOrder(
      await app.takeCounterOrder(cashier, {
        diningOption: "takeaway",
        lines: [
          { dishId: laap.id, quantity: 2 },
          { dishId: water.id, quantity: 3 },
        ],
      }),
    );

    expect(await readOrder(app, cashier, order.id)).toEqual({
      id: order.id,
      takenBy: cashierUsername,
      orderNumber: 1,
      diningOption: "takeaway",
      totalKip: 105_000,
      createdAt: new Date("2026-03-10T05:34:00Z"),
      lines: [
        { nameLo: "ລາບໄກ່", nameEn: "Chicken laap", unitPriceKip: 45_000, quantity: 2 },
        { nameLo: "ນ້ຳດື່ມ", nameEn: null, unitPriceKip: 5_000, quantity: 3 },
      ],
    });
  });

  test("uses the menu's prices and ignores any price sent by the browser", async () => {
    const { app, cashier, laap } = await openRestaurant();
    const tampered = {
      diningOption: "eat_here",
      totalKip: 1,
      lines: [{ dishId: laap.id, quantity: 2, priceKip: 1, unitPriceKip: 1 }],
    };

    const order = expectOrder(await app.takeCounterOrder(cashier, tampered));

    expect(order.totalKip).toBe(90_000);
    expect(order.lines[0]!.unitPriceKip).toBe(45_000);
  });

  test("keeps the dish names and prices it was taken with when the menu changes", async () => {
    const { app, cashier, laap } = await openRestaurant();
    const { id: orderId } = expectOrder(
      await app.takeCounterOrder(cashier, {
        diningOption: "eat_here",
        lines: [{ dishId: laap.id, quantity: 1 }],
      }),
    );

    await editDish(laap.id, { nameLo: "ລາບເປັດ", nameEn: "Duck laap", priceKip: 60_000 });

    const order = await readOrder(app, cashier, orderId);
    expect(order.totalKip).toBe(45_000);
    expect(order.lines).toEqual([
      { nameLo: "ລາບໄກ່", nameEn: "Chicken laap", unitPriceKip: 45_000, quantity: 1 },
    ]);
  });

  test.each([
    ["no dishes", { lines: [] }],
    ["a quantity of zero", { quantity: 0 }],
    ["a negative quantity", { quantity: -1 }],
    ["part of a dish", { quantity: 1.5 }],
    ["more than 99 of a dish", { quantity: 100 }],
    ["no Dining Option", { diningOption: undefined }],
    ["an unknown Dining Option", { diningOption: "delivery" }],
    ["a dish ID that is not an ID", { dishId: "laap" }],
  ])("refuses an Order with %s", async (_, { quantity = 1, dishId, ...change }: Record<string, unknown>) => {
    const { app, cashier, laap } = await openRestaurant();

    const result = await app.takeCounterOrder(cashier, {
      diningOption: "eat_here",
      lines: [{ dishId: dishId ?? laap.id, quantity }],
      ...change,
    });

    expect(result).toEqual({ ok: false, reason: "invalid-order" });
  });

  test("refuses a dish that is not on this Restaurant's menu, without using up an Order Number", async () => {
    const { app, cashier, laap } = await openRestaurant();
    const other = await openRestaurant();
    const takeOrder = (dishId: string) =>
      app.takeCounterOrder(cashier, {
        diningOption: "eat_here",
        lines: [
          { dishId: laap.id, quantity: 1 },
          { dishId, quantity: 1 },
        ],
      });

    expect(await takeOrder(other.laap.id)).toEqual({ ok: false, reason: "dish-not-found" });
    expect(await takeOrder(randomUUID())).toEqual({ ok: false, reason: "dish-not-found" });
    expect(expectOrder(await takeOrder(laap.id)).orderNumber).toBe(1);
  });
});

describe("reading an Order", () => {
  test("finds nothing for another Restaurant's Order or an unknown ID", async () => {
    const { app, cashier, laap } = await openRestaurant();
    const other = await openRestaurant();
    const order = expectOrder(
      await app.takeCounterOrder(cashier, {
        diningOption: "eat_here",
        lines: [{ dishId: laap.id, quantity: 1 }],
      }),
    );
    const notFound = { ok: false, reason: "order-not-found" };

    expect(await app.getOrder(other.cashier, { orderId: order.id })).toEqual(notFound);
    expect(await app.getOrder(other.owner, { orderId: order.id })).toEqual(notFound);
    expect(await app.getOrder(cashier, { orderId: randomUUID() })).toEqual(notFound);
    expect(await app.getOrder(cashier, { orderId: "not-an-id" })).toEqual(notFound);
  });
});

async function readOrder(app: Application, token: string, orderId: string) {
  const result = await app.getOrder(token, { orderId });
  if (!result.ok) throw new Error(`Order refused: ${result.reason}`);
  return result.order;
}
