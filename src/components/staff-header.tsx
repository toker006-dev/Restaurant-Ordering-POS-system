import type { LoggedInStaff } from "@/application";
import { outlinedButton } from "@/components/outlined-button";
import { languageNames, localName, messages, type Language } from "@/i18n";
import { chooseLanguage } from "@/web/language";
import { logOut } from "@/web/session";

type Props = { staff: LoggedInStaff | null; language: Language };

export function StaffHeader({ staff, language }: Props) {
  const text = messages[language];
  return (
    // One row from tablet width up. On a phone, the name and log out wrap below.
    <header className="flex min-h-header flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-1 md:h-header md:flex-nowrap md:py-0">
      {staff && (
        <p className="mr-auto text-lg font-semibold text-primary">
          {localName(staff.restaurant, language)}
        </p>
      )}
      <form
        action={chooseLanguage}
        role="group"
        aria-label={text.language}
        className="ml-auto flex shrink-0 gap-2"
      >
        {Object.entries(languageNames).map(([code, name]) => (
          <button
            key={code}
            name="language"
            value={code}
            lang={code}
            aria-pressed={code === language}
            className="min-h-tap border-b-3 border-transparent px-3 text-ink-quiet hover:bg-fill active:bg-fill aria-pressed:border-accent aria-pressed:font-semibold aria-pressed:text-ink"
          >
            {name}
          </button>
        ))}
      </form>
      {staff && (
        <form action={logOut} className="flex w-full items-center justify-end gap-3 md:w-auto">
          <span className="text-ink-quiet wrap-anywhere">{staff.username}</span>
          <button className={`${outlinedButton} min-h-tap shrink-0 px-3`}>
            {text.logOut}
          </button>
        </form>
      )}
    </header>
  );
}
