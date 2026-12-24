import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import { DINING_OPTIONS, ROLES } from "../application/values";

// Every record belongs to one Restaurant (ADR-0001). Where one record points at
// another, the foreign key includes restaurant_id, so the database itself
// refuses a link between two Restaurants.

const kip = (name: string) => bigint(name, { mode: "number" });

export const diningOption = pgEnum("dining_option", DINING_OPTIONS);

export const staffRole = pgEnum("staff_role", ROLES);

export const restaurants = pgTable("restaurants", {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  nameLo: text("name_lo").notNull(),
  nameEn: text("name_en"),
});

export const staffAccounts = pgTable(
  "staff",
  {
    id: uuid().primaryKey().defaultRandom(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    /** In lower case. Unique across Restaurants, because logging in names no Restaurant. */
    username: text().notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: staffRole().notNull(),
  },
  (table) => [unique().on(table.restaurantId, table.id)],
);

/** One row for each browser that is logged in. */
export const staffSessions = pgTable(
  "staff_sessions",
  {
    /** A hash of the token in the browser's cookie, so this table can't be used to log in. */
    tokenHash: text("token_hash").primaryKey(),
    restaurantId: uuid("restaurant_id").notNull(),
    staffId: uuid("staff_id").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.restaurantId, table.staffId],
      foreignColumns: [staffAccounts.restaurantId, staffAccounts.id],
    }),
  ],
);

export const categories = pgTable(
  "categories",
  {
    id: uuid().primaryKey().defaultRandom(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    nameLo: text("name_lo").notNull(),
    nameEn: text("name_en"),
    position: integer().notNull(),
  },
  (table) => [unique().on(table.restaurantId, table.id)],
);

export const dishes = pgTable(
  "dishes",
  {
    id: uuid().primaryKey().defaultRandom(),
    restaurantId: uuid("restaurant_id").notNull(),
    categoryId: uuid("category_id").notNull(),
    nameLo: text("name_lo").notNull(),
    nameEn: text("name_en"),
    priceKip: kip("price_kip").notNull(),
    position: integer().notNull(),
  },
  (table) => [
    unique().on(table.restaurantId, table.id),
    index().on(table.restaurantId, table.categoryId),
    foreignKey({
      columns: [table.restaurantId, table.categoryId],
      foreignColumns: [categories.restaurantId, categories.id],
    }),
    check("dishes_price_not_negative", sql`${table.priceKip} >= 0`),
  ],
);

/** The last Order Number given out by each Restaurant on each day, Laos time. */
export const orderNumberCounters = pgTable(
  "order_number_counters",
  {
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    day: date({ mode: "string" }).notNull(),
    lastNumber: integer("last_number").notNull(),
  },
  (table) => [primaryKey({ columns: [table.restaurantId, table.day] })],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid().primaryKey().defaultRandom(),
    restaurantId: uuid("restaurant_id")
      .notNull()
      .references(() => restaurants.id),
    /** The day in Laos that the Order Number belongs to. */
    day: date({ mode: "string" }).notNull(),
    orderNumber: integer("order_number").notNull(),
    diningOption: diningOption("dining_option").notNull(),
    totalKip: kip("total_kip").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    /** Empty for an Order that no staff member took. */
    takenByStaffId: uuid("taken_by_staff_id"),
  },
  (table) => [
    unique().on(table.restaurantId, table.id),
    unique().on(table.restaurantId, table.day, table.orderNumber),
    foreignKey({
      columns: [table.restaurantId, table.takenByStaffId],
      foreignColumns: [staffAccounts.restaurantId, staffAccounts.id],
    }),
  ],
);

/** Holds its own copy of names and prices, so menu edits never change an Order. */
export const orderLines = pgTable(
  "order_lines",
  {
    orderId: uuid("order_id").notNull(),
    position: integer().notNull(),
    restaurantId: uuid("restaurant_id").notNull(),
    dishId: uuid("dish_id").notNull(),
    nameLo: text("name_lo").notNull(),
    nameEn: text("name_en"),
    unitPriceKip: kip("unit_price_kip").notNull(),
    quantity: integer().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.orderId, table.position] }),
    foreignKey({
      columns: [table.restaurantId, table.orderId],
      foreignColumns: [orders.restaurantId, orders.id],
    }),
    foreignKey({
      columns: [table.restaurantId, table.dishId],
      foreignColumns: [dishes.restaurantId, dishes.id],
    }),
    check("order_lines_quantity_positive", sql`${table.quantity} > 0`),
  ],
);
