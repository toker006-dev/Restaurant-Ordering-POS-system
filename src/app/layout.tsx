import "@fontsource/noto-sans-lao/400.css";
import "@fontsource/noto-sans-lao/600.css";
import "@fontsource/noto-sans-lao/800.css";
import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { StaffHeader } from "@/components/staff-header";
import { messages } from "@/i18n";
import { getLanguage, getStaff } from "@/web/current";

export async function generateMetadata(): Promise<Metadata> {
  return { title: messages[await getLanguage()].counterTitle };
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Only shows who is logged in. Each page checks access for itself.
  const [language, staff] = await Promise.all([getLanguage(), getStaff()]);
  return (
    <html lang={language}>
      <body>
        <StaffHeader staff={staff} language={language} />
        {children}
      </body>
    </html>
  );
}
