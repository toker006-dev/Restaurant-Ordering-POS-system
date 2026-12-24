"use server";

import { cookies } from "next/headers";
import { isLanguage } from "@/i18n";

export async function chooseLanguage(form: FormData) {
  const language = form.get("language");
  if (!isLanguage(language)) return;
  (await cookies()).set("language", language, {
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
