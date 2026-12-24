import { sql } from "drizzle-orm";
import type { Transaction } from "../db/client";
import { orderNumberCounters } from "../db/schema";
import { dayInLaos } from "../laos-time";

/**
 * Gives out the Restaurant's next Order Number for that day in Laos.
 *
 * The upsert locks the counter row until the transaction ends, so Orders
 * created at the same moment wait their turn and can't share a number. If the
 * transaction fails, the number is given back.
 */
export async function nextOrderNumber(tx: Transaction, restaurantId: string, at: Date) {
  const day = dayInLaos(at);
  const [counter] = await tx
    .insert(orderNumberCounters)
    .values({ restaurantId, day, lastNumber: 1 })
    .onConflictDoUpdate({
      target: [orderNumberCounters.restaurantId, orderNumberCounters.day],
      set: { lastNumber: sql`${orderNumberCounters.lastNumber} + 1` },
    })
    .returning();
  return { day, orderNumber: counter!.lastNumber };
}
