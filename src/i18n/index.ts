import type { LocalName } from "@/application/values";
import en from "./messages/en.json";
import lo from "./messages/lo.json";

export type Language = "lo" | "en";
export type Messages = typeof lo;

export const DEFAULT_LANGUAGE: Language = "lo";
export const languageNames: Record<Language, string> = { lo: "ລາວ", en: "English" };

export const messages: Record<Language, Messages> = { lo, en };

export function isLanguage(value: unknown): value is Language {
  return value === "lo" || value === "en";
}

/** Puts values into a message: fill("Remove {dish}", { dish: "Laap" }). */
export function fill(message: string, values: Record<string, string>) {
  return message.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);
}

/** A name with no English version shows its Lao one, so nothing appears blank. */
export function localName(named: LocalName, language: Language) {
  return language === "en" ? (named.nameEn ?? named.nameLo) : named.nameLo;
}

export function formatKip(amount: number, { kip }: Messages) {
  return `${amount.toLocaleString("en-US")} ${kip}`;
}
