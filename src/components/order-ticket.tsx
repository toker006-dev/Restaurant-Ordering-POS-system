import type { Order } from "@/application";
import { formatKip, messages } from "@/i18n";
import { formatLaosTime } from "@/laos-time";

/**
 * Laid out for 80 mm paper. Always in Lao, whatever language the screen uses.
 *
 * Sized in mm and pt because it is made for paper. Black only: receipt printers
 * have no grey.
 */
export function OrderTicket({ order, label }: { order: Order; label: string }) {
  const text = messages.lo;
  return (
    <article className="w-[80mm] bg-white px-[4mm] py-[5mm] text-[12pt] leading-normal text-black" lang="lo" aria-label={label}>
      <p className="text-center">{text.orderNumber}</p>
      <p
        className="text-center text-[60pt] leading-[1.1] font-extrabold"
        data-testid="order-number"
      >
        {order.orderNumber}
      </p>
      {/* The extra space at the top keeps Lao tone marks clear of the line. */}
      <p className="mt-[2mm] mb-[4mm] border-[0.6mm] border-black pt-[2mm] pb-[1mm] text-center text-[24pt] font-extrabold">
        {text[order.diningOption]}
      </p>
      <ul className="border-t-[0.3mm] border-dashed border-black">
        {order.lines.map((line, index) => (
          <li
            key={index}
            className="grid grid-cols-[10mm_1fr] items-baseline border-b-[0.3mm] border-dashed border-black py-[1.5mm] text-[15pt] font-semibold wrap-anywhere"
          >
            <span className="font-extrabold">{line.quantity}</span>
            <span>{line.nameLo}</span>
          </li>
        ))}
      </ul>
      <p className="mt-[3mm] flex justify-between text-[14pt] font-extrabold">
        <span>{text.total}</span>
        <span>{formatKip(order.totalKip, text)}</span>
      </p>
      <p>
        <time dateTime={order.createdAt.toISOString()}>{formatLaosTime(order.createdAt)}</time>
      </p>
    </article>
  );
}
