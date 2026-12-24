import type { Database } from "../db/client";
import { authorize, getLoggedInStaff, logIn, logOut } from "./access";
import { getMenu } from "./menu";
import { getOrder, takeCounterOrder } from "./orders";
import { createRestaurant } from "./restaurants";

export type { AccessRefusal, LoggedInStaff, LogInResult } from "./access";
export type { CreateRestaurantResult, NewRestaurant } from "./restaurants";
export type { Menu, MenuDish, Restaurant } from "./menu";
export type { Order, OrderLine, OrderResult, OrderRefusal } from "./orders";
export type { DiningOption, LocalName, Role } from "./values";

export type Clock = { now(): Date };

/** What the application layer needs from outside, so tests can control it. */
export type Dependencies = { db: Database; clock: Clock };

/** Every business rule lives behind these actions. Pages only call them. */
export function createApplication(deps: Dependencies) {
  return {
    createRestaurant: createRestaurant.bind(null, deps),
    logIn: logIn.bind(null, deps),
    logOut: logOut.bind(null, deps),
    getLoggedInStaff: getLoggedInStaff.bind(null, deps),
    authorize: authorize.bind(null, deps),
    getMenu: getMenu.bind(null, deps),
    takeCounterOrder: takeCounterOrder.bind(null, deps),
    getOrder: getOrder.bind(null, deps),
  };
}

export type Application = ReturnType<typeof createApplication>;
