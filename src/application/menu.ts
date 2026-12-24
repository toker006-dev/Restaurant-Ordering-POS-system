import { asc, eq } from "drizzle-orm";
import { categories, dishes } from "../db/schema";
import { staffAction } from "./access";
import type { Dependencies } from "./index";
import type { LocalName } from "./values";

export type Restaurant = LocalName & { id: string };

export type MenuDish = LocalName & { id: string; priceKip: number };

export type Menu = (LocalName & { id: string; dishes: MenuDish[] })[];

export const getMenu = staffAction("cashier", async (deps, staff) => ({
  ok: true as const,
  menu: await readMenu(deps, staff.restaurant.id),
}));

async function readMenu({ db }: Dependencies, restaurantId: string): Promise<Menu> {
  const [categoryRows, dishRows] = await Promise.all([
    db
      .select({ id: categories.id, nameLo: categories.nameLo, nameEn: categories.nameEn })
      .from(categories)
      .where(eq(categories.restaurantId, restaurantId))
      .orderBy(asc(categories.position)),
    db
      .select()
      .from(dishes)
      .where(eq(dishes.restaurantId, restaurantId))
      .orderBy(asc(dishes.position)),
  ]);
  const dishesByCategory = Map.groupBy(dishRows, (dish) => dish.categoryId);

  return categoryRows.map((category) => ({
    ...category,
    dishes: (dishesByCategory.get(category.id) ?? []).map(({ id, nameLo, nameEn, priceKip }) => ({
      id,
      nameLo,
      nameEn,
      priceKip,
    })),
  }));
}
