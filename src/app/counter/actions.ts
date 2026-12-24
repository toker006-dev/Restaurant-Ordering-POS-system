"use server";

import { redirect } from "next/navigation";
import type { DiningOption } from "@/application";
import { getApplication, getSessionToken } from "@/web/current";

export type CounterOrderForm = {
  diningOption: DiningOption;
  lines: { dishId: string; quantity: number }[];
};

/** Shows the Order Ticket, or returns why the Order was refused. */
export async function confirmCash({ diningOption, lines }: CounterOrderForm) {
  const token = await getSessionToken();
  const result = await getApplication().takeCounterOrder(token, { diningOption, lines });
  if (!result.ok) {
    if (result.reason === "not-logged-in") redirect("/login");
    return result.reason;
  }
  redirect(`/counter/orders/${result.order.id}`);
}
