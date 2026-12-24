import { redirect } from "next/navigation";
import { messages } from "@/i18n";
import { getLanguage, getStaff } from "@/web/current";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  const [staff, language] = await Promise.all([getStaff(), getLanguage()]);
  if (staff) redirect("/counter");
  return <LoginForm text={messages[language]} />;
}
