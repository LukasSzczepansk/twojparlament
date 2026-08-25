import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/ui/primitives";
import { getCurrentUser } from "@/lib/auth";
import {
  listApprovedQuestionsForDelivery,
  listPendingQuestionsForModeration,
  listRecentlySentQuestionsForModeration,
} from "@/server/queries";
import { ModerationQueue } from "./ModerationQueue";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Moderacja" };

export default async function ModerationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/logowanie?next=/admin/moderacja");
  if (user.role !== "moderator" && user.role !== "admin") redirect("/");

  const [pending, approved, sent] = await Promise.all([
    listPendingQuestionsForModeration(),
    listApprovedQuestionsForDelivery(),
    listRecentlySentQuestionsForModeration(),
  ]);

  return (
    <main className="container-page max-w-5xl py-8 sm:py-10">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[var(--color-action-600)]">Panel redakcyjny</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--color-ink-950)]">Moderacja pytań</h1>
        <p className="mt-3 text-[var(--color-ink-600)]">
          Najpierw zatwierdzasz treść. <strong>Zatwierdzenie nie wysyła żadnego e-maila.</strong> Dopiero w drugim kroku
          oglądasz adres i treść wiadomości, a następnie ręcznie klikasz „Wyślij e-mail do posła”.
        </p>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Stat label="Do moderacji" value={pending.length} />
        <Stat label="Zaakceptowane — do wysłania" value={approved.length} />
        <Stat label="Ostatnio wysłane" value={sent.length} />
      </div>

      <section className="mt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-400)]">Krok 1</p>
            <h2 className="mt-1 text-xl font-bold text-[var(--color-ink-950)]">Sprawdź i zatwierdź</h2>
          </div>
          <span className="text-sm text-[var(--color-ink-400)]">{pending.length} oczekujących</span>
        </div>

        {pending.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Kolejka moderacji jest pusta" description="Nie ma nowych pytań wymagających decyzji." />
          </div>
        ) : (
          <div className="mt-4">
            <ModerationQueue mode="review" items={pending} />
          </div>
        )}
      </section>

      <section className="mt-12 border-t border-[var(--color-ink-100)] pt-10">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-action-600)]">Krok 2</p>
            <h2 className="mt-1 text-xl font-bold text-[var(--color-ink-950)]">Ręcznie wyślij do posła</h2>
            <p className="mt-1 text-sm text-[var(--color-ink-500)]">Tutaj nic nie dzieje się automatycznie. Każda wiadomość wymaga osobnego kliknięcia.</p>
          </div>
          <span className="text-sm text-[var(--color-ink-400)]">{approved.length} gotowych</span>
        </div>

        {approved.length === 0 ? (
          <div className="mt-4">
            <EmptyState title="Brak pytań gotowych do wysłania" description="Po zatwierdzeniu pytania pojawią się tutaj." />
          </div>
        ) : (
          <div className="mt-4">
            <ModerationQueue mode="delivery" items={approved} />
          </div>
        )}
      </section>

      {sent.length > 0 ? (
        <section className="mt-12 border-t border-[var(--color-ink-100)] pt-10">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-ink-400)]">Historia</p>
          <h2 className="mt-1 text-xl font-bold text-[var(--color-ink-950)]">Ostatnio przekazane pytania</h2>
          <div className="mt-4 overflow-hidden rounded-xl border border-[var(--color-ink-100)] bg-white">
            {sent.map((item, index) => (
              <div key={item.id} className={`px-4 py-3 sm:px-5 ${index ? "border-t border-[var(--color-ink-100)]" : ""}`}>
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-center">
                  <p className="text-sm font-semibold text-[var(--color-ink-800)]">{item.politicianFullName}</p>
                  <p className="text-xs text-[var(--color-ink-400)]">{item.sentAt ? item.sentAt.toLocaleString("pl-PL") : "—"}</p>
                </div>
                <p className="mt-1 line-clamp-1 text-sm text-[var(--color-ink-500)]">{item.content}</p>
                <p className="mt-1 text-xs text-[var(--color-ink-400)]">{item.politicianEmail ?? "Brak adresu"}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--color-ink-100)] bg-white px-4 py-4">
      <p className="text-2xl font-bold text-[var(--color-ink-950)]">{value}</p>
      <p className="mt-1 text-xs text-[var(--color-ink-500)]">{label}</p>
    </div>
  );
}
