import { redirect } from "next/navigation";
import { messages } from "@/i18n";
import { getApplication, getLanguage, requireStaff } from "@/web/current";
import { CounterScreen } from "./counter-screen";

export default async function CounterPage() {
  const [{ token }, language] = await Promise.all([requireStaff(), getLanguage()]);
  const result = await getApplication().getMenu(token);
  if (!result.ok) redirect("/login");
  return <CounterScreen menu={result.menu} language={language} text={messages[language]} />;
}
