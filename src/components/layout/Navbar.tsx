"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { Logo } from "./Logo";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import type { SessionUser } from "@/types";

const NAV_LINKS = [
  { href: "/politycy", label: "Posłowie" },
  { href: "/glosowania", label: "Głosowania" },
  { href: "/pytania", label: "Pytania" },
  { href: "/partie", label: "Partie" },
  { href: "/sejm", label: "Sejm" },
  { href: "/o-projekcie", label: "O nas" },
];

export function Navbar({ user }: { user: SessionUser | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => setMobileOpen(false), [pathname]);

  function submitSearch(formData: FormData) {
    const q = String(formData.get("q") ?? "").trim();
    router.push(q ? `/politycy?q=${encodeURIComponent(q)}` : "/politycy");
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-ink-100)] bg-white">
      <nav className="container-page flex h-[60px] items-center gap-4 sm:h-[66px] lg:gap-6 xl:gap-8">
        <Logo className="shrink-0" />

        <div className="hidden h-full min-w-0 flex-1 items-stretch lg:flex">
          <ul className="flex h-full items-center gap-1 xl:gap-2">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href || pathname.startsWith(link.href + "/");
              return (
                <li key={link.href} className="h-full">
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={`relative flex h-full items-center px-2.5 text-[12.5px] font-medium tracking-[-0.01em] transition-colors duration-150 xl:px-3 ${
                      active
                        ? "text-[var(--color-ink-950)]"
                        : "text-[var(--color-ink-700)] hover:text-[var(--color-ink-950)]"
                    }`}
                  >
                    {link.label}
                    {active ? (
                      <span
                        className="absolute inset-x-2.5 bottom-0 h-[2px] bg-[var(--color-action-700)] xl:inset-x-3"
                        aria-hidden="true"
                      />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="ml-auto flex min-w-0 items-center gap-2.5 sm:gap-3">
          <form
            action={submitSearch}
            className="group hidden h-10 w-[250px] items-center border border-[var(--color-ink-200)] bg-white px-3 transition-colors duration-150 focus-within:border-[var(--color-brand-700)] xl:flex 2xl:w-[310px]"
          >
            <input
              name="q"
              aria-label="Szukaj posła, okręgu lub miejscowości"
              placeholder="Szukaj posła, okręgu lub miejscowości"
              className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[var(--color-ink-900)] outline-none placeholder:text-[var(--color-ink-400)]"
            />
            <Search className="ml-2 h-[17px] w-[17px] shrink-0 text-[var(--color-ink-400)] transition-colors duration-150 group-focus-within:text-[var(--color-brand-700)]" />
          </form>

          {user ? (
            <Dropdown
              trigger={() => (
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-ink-200)] bg-white text-[11.5px] font-semibold text-[var(--color-ink-900)] transition-colors duration-150 hover:border-[var(--color-ink-300)] hover:bg-[var(--color-paper-50)]"
                  aria-label="Otwórz menu konta"
                >
                  {(user.name ?? user.email).charAt(0).toUpperCase()}
                </span>
              )}
            >
              {(close) => (
                <>
                  <div className="border-b border-[var(--color-ink-100)] px-3 py-2.5 text-xs text-[var(--color-ink-500)]">
                    {user.email}
                  </div>
                  <DropdownItem href="/dla-ciebie">Dla Ciebie</DropdownItem>
                  {user.role === "moderator" || user.role === "admin" ? (
                    <DropdownItem href="/admin/moderacja">Moderacja</DropdownItem>
                  ) : null}
                  {user.role === "politician" ? <DropdownItem href="/panel">Panel posła</DropdownItem> : null}
                  <form action="/api/auth/logout" method="post" onSubmit={close}>
                    <button
                      type="submit"
                      className="w-full px-3 py-2 text-left text-sm text-[var(--color-ink-700)] hover:bg-[var(--color-paper-50)]"
                    >
                      Wyloguj się
                    </button>
                  </form>
                </>
              )}
            </Dropdown>
          ) : (
            <Link
              href="/logowanie"
              className="hidden whitespace-nowrap text-[12.5px] font-medium text-[var(--color-ink-800)] transition-colors duration-150 hover:text-[var(--color-action-700)] sm:block"
            >
              Zaloguj się
            </Link>
          )}

          <button
            className="inline-flex h-10 w-10 items-center justify-center border border-transparent text-[var(--color-ink-800)] transition-colors duration-150 hover:border-[var(--color-ink-100)] hover:bg-[var(--color-paper-50)] lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Zamknij menu" : "Otwórz menu"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {mobileOpen ? (
        <div className="border-t border-[var(--color-ink-100)] bg-white lg:hidden">
          <div className="container-page safe-bottom max-h-[calc(100dvh-61px)] overflow-y-auto py-3 sm:max-h-[calc(100dvh-67px)]">
            <form
              action={submitSearch}
              className="flex h-11 items-center border border-[var(--color-ink-200)] bg-white px-3 focus-within:border-[var(--color-brand-700)]"
            >
              <Search className="mr-2.5 h-4 w-4 shrink-0 text-[var(--color-ink-400)]" />
              <input
                name="q"
                aria-label="Szukaj posła, okręgu lub miejscowości"
                placeholder="Szukaj posła, okręgu lub miejscowości"
                className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-[var(--color-ink-400)]"
                autoFocus
              />
            </form>

            <ul className="mt-4 border-y border-[var(--color-ink-100)]">
              {NAV_LINKS.map((link) => {
                const active = pathname === link.href || pathname.startsWith(link.href + "/");
                return (
                  <li key={link.href} className="border-b border-[var(--color-ink-100)] last:border-b-0">
                    <Link
                      href={link.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex min-h-12 items-center justify-between py-2 text-[15px] font-medium ${
                        active ? "text-[var(--color-action-700)]" : "text-[var(--color-ink-900)]"
                      }`}
                    >
                      <span>{link.label}</span>
                      <span aria-hidden className="text-[var(--color-ink-300)]">→</span>
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="pt-3">
              {!user ? (
                <Link href="/logowanie" className="flex min-h-11 items-center text-sm font-semibold text-[var(--color-ink-900)]">
                  Zaloguj się
                </Link>
              ) : (
                <div>
                  <p className="pb-2 text-[11px] text-[var(--color-ink-500)]">Zalogowano jako {user.email}</p>
                  <div className="border-y border-[var(--color-ink-100)]">
                    <Link href="/dla-ciebie" className="flex min-h-11 items-center border-b border-[var(--color-ink-100)] text-sm font-medium text-[var(--color-ink-800)]">
                      Dla Ciebie
                    </Link>
                    {user.role === "moderator" || user.role === "admin" ? (
                      <Link href="/admin/moderacja" className="flex min-h-11 items-center border-b border-[var(--color-ink-100)] text-sm font-medium text-[var(--color-ink-800)]">
                        Moderacja
                      </Link>
                    ) : null}
                    {user.role === "politician" ? (
                      <Link href="/panel" className="flex min-h-11 items-center border-b border-[var(--color-ink-100)] text-sm font-medium text-[var(--color-ink-800)]">
                        Panel posła
                      </Link>
                    ) : null}
                    <form action="/api/auth/logout" method="post">
                      <button type="submit" className="flex min-h-11 w-full items-center text-left text-sm font-medium text-[var(--color-ink-700)]">
                        Wyloguj się
                      </button>
                    </form>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
