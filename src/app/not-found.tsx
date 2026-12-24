import Link from "next/link";
import { mainButton } from "@/components/main-button";
import { messages } from "@/i18n";
import { getLanguage } from "@/web/current";

export default async function NotFound() {
  const text = messages[await getLanguage()];
  return (
    <main className="grid justify-items-start gap-4 px-4 py-8">
      <h1 className="text-2xl font-semibold text-primary">{text.pageNotFound}</h1>
      <Link href="/counter" className={mainButton}>
        {text.goToCounter}
      </Link>
    </main>
  );
}
