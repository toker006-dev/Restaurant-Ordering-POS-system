import { and, asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { dishes, orderLines, orders, staffAccounts } from "../db/schema";
import { staffAction, type AccessRefusal } from "./access";
import { DINING_OPTIONS, MAX_QUANTITY, type DiningOption, type LocalName } from "./values";
import { nextOrderNumber } from "./order-numbers";

// Fields not listed here, such as a price, are dropped.
const chosenDishes = z.object({
  diningOption: z.enum(DINING_OPTIONS),
  lines: z
    .array(z.object({ dishId: z.uuid(), quantity: z.int().min(1).max(MAX_QUANTITY) }))
    .min(1)
    .max(100),
});

export type OrderLine = LocalName & { unitPriceKip: number; quantity: number };

export type Order = {
  id: string;
  orderNumber: number;
  diningOption: DiningOption;
  totalKip: number;
  createdAt: Date;
  /** The username of the staff member who took it, or null if none did. */
  takenBy: string | null;
  lines: OrderLine[];
};

export type OrderRefusal = AccessRefusal | "invalid-order" | "dish-not-found";
export type OrderResult = { ok: true; order: Order } | { ok: false; reason: OrderRefusal };

/** It all comes from the browser, so it is checked here. */
type CounterOrderRequest = { diningOption?: unknown; lines?: unknown };

export const takeCounterOrder = staffAction(
  "cashier",
  async ({ db, clock }, staff, request: CounterOrderRequest): Promise<OrderResult> => {
    const chosen = chosenDishes.safeParse(request);
    if (!chosen.success) return { ok: false, reason: "invalid-order" };
    const { diningOption, lines } = chosen.data;
    const restaurantId = staff.restaurant.id;
    const createdAt = clock.now();

    return db.transaction(async (tx) => {
      const found = await tx
        .select()
        .from(dishes)
        .where(
          and(
            eq(dishes.restaurantId, restaurantId),
            inArray(
              dishes.id,
              lines.map((line) => line.dishId),
            ),
          ),
        );
      const dishById = new Map(found.map((dish) => [dish.id, dish]));

      const pricedLines: (OrderLine & { dishId: string })[] = [];
      for (const { dishId, quantity } of lines) {
        const dish = dishById.get(dishId);
        if (!dish) return { ok: false, reason: "dish-not-found" };
        const { nameLo, nameEn, priceKip: unitPriceKip } = dish;
        pricedLines.push({ dishId, nameLo, nameEn, unitPriceKip, quantity });
      }
      const totalKip = pricedLines.reduce((sum, line) => sum + line.unitPriceKip * line.quantity, 0);

      const { day, orderNumber } = await nextOrderNumber(tx, restaurantId, createdAt);
      const [created] = await tx
        .insert(orders)
        .values({
          restaurantId,
          day,
          orderNumber,
          diningOption,
          totalKip,
          createdAt,
          takenByStaffId: staff.id,
        })
        .returning({ id: orders.id });
      const orderId = created!.id;
      await tx
        .insert(orderLines)
        .values(pricedLines.map((line, position) => ({ ...line, orderId, restaurantId, position })));

      return {
        ok: true,
        order: {
          id: orderId,
          orderNumber,
          diningOption,
          totalKip,
          createdAt,
          takenBy: staff.username,
          lines: pricedLines.map(({ nameLo, nameEn, unitPriceKip, quantity }) => ({
            nameLo,
            nameEn,
            unitPriceKip,
            quantity,
          })),
        },
      };
    });
  },
);

export const getOrder = staffAction(
  "cashier",
  async (
    { db },
    staff,
    { orderId }: { orderId: string },
  ): Promise<{ ok: true; order: Order } | { ok: false; reason: "order-not-found" }> => {
    const notFound = { ok: false, reason: "order-not-found" } as const;
    if (!z.uuid().safeParse(orderId).success) return notFound;

    const [order] = await db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        diningOption: orders.diningOption,
        totalKip: orders.totalKip,
        createdAt: orders.createdAt,
        takenBy: staffAccounts.username,
      })
      .from(orders)
      .leftJoin(staffAccounts, eq(staffAccounts.id, orders.takenByStaffId))
      .where(and(eq(orders.restaurantId, staff.restaurant.id), eq(orders.id, orderId)));
    if (!order) return notFound;

    const lines = await db
      .select({
        nameLo: orderLines.nameLo,
        nameEn: orderLines.nameEn,
        unitPriceKip: orderLines.unitPriceKip,
        quantity: orderLines.quantity,
      })
      .from(orderLines)
      .where(eq(orderLines.orderId, orderId))
      .orderBy(asc(orderLines.position));
    return { ok: true, order: { ...order, lines } };
  },
);
