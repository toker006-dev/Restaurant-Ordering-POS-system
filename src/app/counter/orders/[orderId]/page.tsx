import Link from "next/link";
import { notFound } from "next/navigation";
import { mainButton } from "@/components/main-button";
import { OrderTicket } from "@/components/order-ticket";
import { messages } from "@/i18n";
import { getApplication, getLanguage, requireStaff } from "@/web/current";

export default async function OrderPage({ params }: PageProps<"/counter/orders/[orderId]">) {
  const [{ token }, { orderId }, language] = await Promise.all([
    requireStaff(),
    params,
    getLanguage(),
  ]);
  const result = await getApplication().getOrder(token, { orderId });
  if (!result.ok) notFound();

  const text = messages[language];
  return (
    <main className="grid justify-items-center gap-6 px-2 pt-6 pb-8">
      {/* The line shows the edge of the paper on a white screen. It isn't part of the ticket. */}
      <div className="border border-control-line">
        <OrderTicket order={result.order} label={text.orderTicket} />
      </div>
      <Link href="/counter" className={`${mainButton} w-[80mm]`}>
        {text.newOrder}
      </Link>
    </main>
  );
}
