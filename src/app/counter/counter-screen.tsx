"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { DiningOption, Menu, MenuDish } from "@/application";
import { DINING_OPTIONS, MAX_QUANTITY } from "@/application/values";
import { mainButton } from "@/components/main-button";
import { outlinedButton } from "@/components/outlined-button";
import { fill, formatKip, localName, type Language, type Messages } from "@/i18n";
import { confirmCash } from "./actions";

type Props = { menu: Menu; language: Language; text: Messages };
type ChosenDish = { dish: MenuDish; quantity: number };

const stepperButton = `${outlinedButton} size-tap text-xl leading-none`;

export function CounterScreen({ menu, language, text }: Props) {
  const [chosen, setChosen] = useState<ChosenDish[]>([]);
  const [diningOption, setDiningOption] = useState<DiningOption | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  // Only shown to staff. The server works out the real total from the menu.
  const total = chosen.reduce((sum, { dish, quantity }) => sum + dish.priceKip * quantity, 0);
  const quantityOf = (dish: MenuDish) =>
    chosen.find((line) => line.dish.id === dish.id)?.quantity ?? 0;

  function add(dish: MenuDish) {
    setChosen((lines) =>
      lines.some((line) => line.dish.id === dish.id)
        ? changeQuantity(lines, dish, 1)
        : [...lines, { dish, quantity: 1 }],
    );
  }

  function confirm() {
    if (!diningOption) return;
    setProblem(null);
    startSaving(async () => {
      try {
        const refusal = await confirmCash({
          diningOption,
          lines: chosen.map(({ dish, quantity }) => ({ dishId: dish.id, quantity })),
        });
        if (refusal) setProblem(text.refusals[refusal]);
      } catch (error) {
        unstable_rethrow(error);
        setProblem(text.orderNotSaved);
      }
    });
  }

  return (
    // The menu and the Order sit side by side from tablet width up.
    <main className="items-start md:grid md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_24rem]">
      <section className="p-4 lg:p-6" aria-label={text.menu}>
        {menu.map((category) => (
          <div key={category.id}>
            <h2 className="mb-2 text-lg font-semibold text-primary">{localName(category, language)}</h2>
            <ul className="mb-6 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2 lg:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
              {category.dishes.map((dish) => {
                const quantity = quantityOf(dish);
                return (
                  <li key={dish.id}>
                    <button
                      className={`${outlinedButton} relative flex size-full min-h-22 flex-col justify-between p-3 text-left`}
                      onClick={() => add(dish)}
                      disabled={saving || quantity >= MAX_QUANTITY}
                    >
                      <span className="pr-8 font-semibold">{localName(dish, language)}</span>
                      <span className="text-ink-quiet tabular-nums">{formatKip(dish.priceKip, text)}</span>
                      {quantity > 0 && (
                        <span className="absolute top-2 right-2 min-w-7 rounded-full bg-accent px-1 text-center leading-7 font-semibold">
                          {quantity}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <section
        className="flex flex-col border-t border-line p-4 md:sticky md:top-0 md:h-[calc(100dvh-var(--spacing-header))] md:border-t-0 md:border-l lg:p-6"
        aria-label={text.order}
      >
        <h1 className="text-xl font-semibold text-primary">{text.order}</h1>

        {chosen.length === 0 ? (
          <p className="flex-1 pt-2 pb-6 text-ink-quiet">{text.emptyOrder}</p>
        ) : (
          // The side space leaves room for the focus ring, which scrolling would cut off.
          <ul className="flex-1 md:-mx-2 md:min-h-24 md:overflow-y-auto md:px-2">
            {chosen.map(({ dish, quantity }) => {
              const name = localName(dish, language);
              return (
                <li
                  key={dish.id}
                  className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-line py-3 tabular-nums"
                >
                  <span className="font-semibold">{name}</span>
                  <span>{formatKip(dish.priceKip * quantity, text)}</span>
                  <span className="flex items-center">
                    <button
                      className={stepperButton}
                      aria-label={fill(text.oneFewer, { dish: name })}
                      disabled={saving || quantity <= 1}
                      onClick={() => setChosen((lines) => changeQuantity(lines, dish, -1))}
                    >
                      −
                    </button>
                    <span className="min-w-tap text-center text-lg font-semibold">{quantity}</span>
                    <button
                      className={stepperButton}
                      aria-label={fill(text.oneMore, { dish: name })}
                      disabled={saving || quantity >= MAX_QUANTITY}
                      onClick={() => setChosen((lines) => changeQuantity(lines, dish, 1))}
                    >
                      +
                    </button>
                  </span>
                  <button
                    className="-mr-2 min-h-tap min-w-tap justify-self-end rounded-md px-2 text-right text-ink-quiet underline underline-offset-[0.3em] hover:enabled:bg-fill active:enabled:bg-fill"
                    aria-label={fill(text.removeDish, { dish: name })}
                    disabled={saving}
                    onClick={() =>
                      setChosen((lines) => lines.filter((line) => line.dish.id !== dish.id))
                    }
                  >
                    {text.remove}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="grid gap-3 pt-4">
          <fieldset className="grid grid-cols-2 gap-2" disabled={saving}>
            <legend className="sr-only">{text.diningOption}</legend>
            {DINING_OPTIONS.map((option) => (
              <label
                key={option}
                className="relative flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-md border border-control-line px-2 hover:bg-fill active:bg-fill has-checked:border-accent has-checked:font-semibold has-checked:inset-ring has-checked:inset-ring-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary"
              >
                {/* Invisible, but covers the whole button so that it takes the tap. */}
                <input
                  className="absolute inset-0 size-full cursor-[inherit] opacity-0"
                  type="radio"
                  name="diningOption"
                  checked={diningOption === option}
                  onChange={() => setDiningOption(option)}
                />
                {diningOption === option && <TickIcon />}
                {text[option]}
              </label>
            ))}
          </fieldset>

          <p className="flex items-baseline justify-between tabular-nums">
            <span>{text.total}</span>
            <strong className="text-2xl font-extrabold">{formatKip(total, text)}</strong>
          </p>

          {chosen.length > 0 && !diningOption && (
            <p className="text-ink-quiet">{text.chooseDiningOption}</p>
          )}
          {problem && (
            <p className="font-semibold text-error" role="alert">
              {problem}
            </p>
          )}

          <button
            className={mainButton}
            disabled={saving || chosen.length === 0 || !diningOption}
            onClick={confirm}
          >
            {saving ? text.saving : fill(text.cashReceived, { total: formatKip(total, text) })}
          </button>
        </div>
      </section>
    </main>
  );
}

function TickIcon() {
  return (
    <svg
      className="size-5 shrink-0 fill-none stroke-accent stroke-2"
      viewBox="0 0 24 24"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

function changeQuantity(lines: ChosenDish[], dish: MenuDish, by: number) {
  return lines.map((line) =>
    line.dish.id === dish.id
      ? { ...line, quantity: Math.min(MAX_QUANTITY, Math.max(1, line.quantity + by)) }
      : line,
  );
}
