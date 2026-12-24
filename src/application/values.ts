// Kept apart from the actions so that browser code can import it without the database.

export const DINING_OPTIONS = ["eat_here", "takeaway"] as const;
export type DiningOption = (typeof DINING_OPTIONS)[number];

/** An Owner can do everything a Cashier can, and more. */
export const ROLES = ["owner", "cashier"] as const;
export type Role = (typeof ROLES)[number];

/** The most of one dish that a single line can hold. */
export const MAX_QUANTITY = 99;

/** A name in Lao, with an English version if there is one. */
export type LocalName = { nameLo: string; nameEn: string | null };
