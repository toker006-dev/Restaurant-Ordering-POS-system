"use client";

import { useActionState, useState } from "react";
import { mainButton } from "@/components/main-button";
import type { Messages } from "@/i18n";
import { logIn } from "@/web/session";

const field =
  "min-h-12 w-full rounded-md border border-control-line px-3 text-lg hover:border-primary active:bg-fill";

export function LoginForm({ text }: { text: Messages }) {
  const [state, submit, loggingIn] = useActionState(logIn, { username: "", wrong: false });
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="mx-auto max-w-96 px-4 py-8">
      <h1 className="mb-6 text-xl font-semibold text-primary">{text.logIn}</h1>
      <form action={submit} className="grid gap-4">
        <label className="grid gap-1 font-semibold">
          {text.username}
          <input
            className={`${field} font-normal`}
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            // A failed try clears the form, so the username is put back.
            defaultValue={state.username}
          />
        </label>
        <div className="grid gap-1">
          <label className="grid gap-1 font-semibold">
            {text.password}
            <input
              className={`${field} font-normal`}
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <label className="-mx-2 flex min-h-tap cursor-pointer items-center gap-2 justify-self-start rounded-md px-2 hover:bg-fill active:bg-fill">
            <input
              className="size-5 accent-accent"
              type="checkbox"
              checked={showPassword}
              onChange={(event) => setShowPassword(event.target.checked)}
            />
            {text.showPassword}
          </label>
        </div>
        {state.wrong && !loggingIn && (
          <p className="font-semibold text-error" role="alert">
            {text.wrongLogin}
          </p>
        )}
        <button className={mainButton} disabled={loggingIn}>
          {loggingIn ? text.loggingIn : text.logIn}
        </button>
      </form>
    </main>
  );
}
