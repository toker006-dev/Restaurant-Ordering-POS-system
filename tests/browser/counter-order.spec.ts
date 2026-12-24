import { expect, test } from "@playwright/test";
import { SAMPLE_PASSWORD } from "../../src/sample/sample-menu";

/** The time now in Laos, always 7 hours ahead of UTC, as "24/12/2026 10:49". */
function laosTimeNow() {
  const [date, time] = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().split("T");
  return `${date!.split("-").reverse().join("/")} ${time!.slice(0, 5)}`;
}

test("staff take a Counter Order and see its Order Ticket", async ({ page }) => {
  // The counter can't be used without logging in.
  await page.goto("/counter");
  await expect(page).toHaveURL("/login");

  // Lao is the default. A wrong password keeps the visitor out.
  await expect(page.locator("html")).toHaveAttribute("lang", "lo");
  const password = page.getByLabel("ລະຫັດຜ່ານ", { exact: true });
  const logIn = page.getByRole("button", { name: "ເຂົ້າສູ່ລະບົບ" });
  await page.getByLabel("ຊື່ຜູ້ໃຊ້").fill("sample-cashier");
  await password.fill("not the password");
  await logIn.click();
  await expect(page.getByText("ຊື່ຜູ້ໃຊ້ ຫຼື ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ")).toBeVisible();
  await password.fill(SAMPLE_PASSWORD);
  await logIn.click();

  // Papaya salad is added here and removed later.
  await page.getByRole("button", { name: /^ຕຳໝາກຫຸ່ງ/ }).click();

  // Switching language keeps the dishes already chosen.
  await page.getByRole("button", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  const order = page.getByRole("region", { name: "Order" });
  await expect(order.getByText("Papaya salad")).toBeVisible();

  // A dish with no English name shows its Lao one.
  await expect(page.getByRole("button", { name: /^ເອາະຫຼາມ/ })).toBeVisible();

  await page.getByRole("button", { name: /^Chicken laap/ }).click();
  await page.getByRole("button", { name: /^Drinking water/ }).click();
  await order.getByRole("button", { name: "One more Chicken laap" }).click();
  await order.getByRole("button", { name: "One more Drinking water" }).click();
  await order.getByRole("button", { name: "One fewer Drinking water" }).click();
  await order.getByRole("button", { name: "Remove Papaya salad" }).click();
  await expect(order.getByText("Papaya salad")).toHaveCount(0);

  const confirm = order.getByRole("button", { name: "Cash received: 95,000 kip" });
  await expect(confirm).toBeDisabled();
  await order.getByRole("radio", { name: "Takeaway" }).check();
  const before = laosTimeNow();
  await confirm.click();

  // The Order Ticket is in Lao even though the screen is in English.
  const ticket = page.getByRole("article", { name: "Order Ticket" });
  await expect(ticket.getByTestId("order-number")).toHaveText(/^[1-9]\d*$/);
  await expect(ticket).toContainText("ຫໍ່ກັບບ້ານ");
  await expect(ticket.getByRole("listitem")).toHaveText([/2.*ລາບໄກ່/, /1.*ນ້ຳດື່ມ/]);
  await expect(ticket).toContainText("95,000 ກີບ");
  const shownTime = await ticket.getByRole("time").textContent();
  expect([before, laosTimeNow()]).toContain(shownTime);

  const ticketUrl = page.url();
  await page.getByRole("link", { name: "New Order" }).click();
  await expect(page.getByRole("region", { name: "Order" }).getByRole("listitem")).toHaveCount(0);

  // After logging out, neither the counter nor the ticket can be opened.
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL("/login");
  for (const url of ["/counter", ticketUrl]) {
    await page.goto(url);
    await expect(page).toHaveURL("/login");
  }
});
