"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Mail, Pencil, Send, ShieldCheck, X } from "lucide-react";
import { Avatar, Button, Textarea } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { formatDate } from "@/lib/utils";

type ReviewItem = {
  id: string;
  content: string;
  publicAuthorName: string;
  submittedAt: Date;
  politicianFullName: string;
  topicName: string | null;
};

type DeliveryItem = {
  id: string;
  content: string;
  publicAuthorName: string;
  submittedAt: Date;
  approvedAt: Date | null;
  politicianFullName: string;
  politicianEmail: string | null;
  politicianPhotoUrl: string | null;
  topicName: string | null;
};

export function ModerationQueue(
  props:
    | { mode: "review"; items: ReviewItem[] }
    | { mode: "delivery"; items: DeliveryItem[] },
) {
  return (
    <div className="flex flex-col gap-4">
      {props.mode === "review"
        ? props.items.map((item) => <ReviewCard key={item.id} item={item} />)
        : props.items.map((item) => <DeliveryCard key={item.id} item={item} />)}
    </div>
  );
}

function ReviewCard({ item }: { item: ReviewItem }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(item.content);
  const [rejectionOpen, setRejectionOpen] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function act(action: "approved" | "rejected" | "edited") {
    setBusy(true);
    try {
      const res = await fetch(`/api/questions/${item.id}/moderate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          note: action === "rejected" ? note.trim() || undefined : undefined,
          editedContent: action === "edited" ? content : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.push(
          action === "approved"
            ? "Pytanie zatwierdzone. Nie wysłano jeszcze żadnego e-maila."
            : action === "rejected"
              ? "Pytanie odrzucone."
              : "Zapisano techniczną poprawkę.",
        );
        router.refresh();
      } else {
        toast.push(data.error ?? "Nie udało się wykonać akcji.", "error");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[var(--color-ink-100)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-ink-400)]">
        <span>#{item.id.slice(0, 8)}</span>
        <span>{formatDate(item.submittedAt)}</span>
      </div>
      <div className="mt-3 grid gap-1 text-sm text-[var(--color-ink-600)] sm:grid-cols-2">
        <p><span className="text-[var(--color-ink-400)]">Autor: </span>{item.publicAuthorName}</p>
        <p><span className="text-[var(--color-ink-400)]">Poseł: </span>{item.politicianFullName}</p>
        <p><span className="text-[var(--color-ink-400)]">Temat: </span>{item.topicName ?? "—"}</p>
      </div>

      {editing ? (
        <Textarea className="mt-4" rows={5} value={content} onChange={(e) => setContent(e.target.value)} />
      ) : (
        <p className="mt-4 text-base font-semibold leading-relaxed text-[var(--color-ink-950)]">{item.content}</p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => act("approved")} disabled={busy}>
          <Check className="h-4 w-4" /> Zatwierdź
        </Button>
        {editing ? (
          <Button size="sm" variant="secondary" onClick={() => act("edited")} disabled={busy}>
            Zapisz poprawkę
          </Button>
        ) : (
          <Button size="sm" variant="secondary" onClick={() => setEditing(true)} disabled={busy}>
            <Pencil className="h-3.5 w-3.5" /> Edytuj technicznie
          </Button>
        )}
        <Button size="sm" variant="danger" onClick={() => setRejectionOpen((v) => !v)} disabled={busy}>
          <X className="h-3.5 w-3.5" /> Odrzuć
        </Button>
      </div>

      {rejectionOpen ? (
        <div className="mt-4 rounded-xl border border-[var(--color-negative-100)] bg-[var(--color-negative-100)]/25 p-4">
          <label className="text-sm font-medium text-[var(--color-ink-800)]" htmlFor={`reject-${item.id}`}>Powód odrzucenia</label>
          <Textarea id={`reject-${item.id}`} className="mt-2" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Np. pytanie zawiera dane prywatne lub narusza zasady moderacji." />
          <Button className="mt-3" size="sm" variant="danger" onClick={() => act("rejected")} disabled={busy}>Potwierdź odrzucenie</Button>
        </div>
      ) : null}

      <div className="mt-5 flex items-start gap-2 rounded-xl bg-[var(--color-paper-50)] px-4 py-3 text-xs leading-relaxed text-[var(--color-ink-500)]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        Kliknięcie „Zatwierdź” tylko przenosi pytanie do kolejki wysyłki. Nie kontaktuje się z posłem.
      </div>
    </div>
  );
}

function DeliveryCard({ item }: { item: DeliveryItem }) {
  const [preview, setPreview] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const toast = useToast();
  const recipient = item.politicianEmail;

  async function send() {
    if (!confirm || !recipient) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/questions/${item.id}/send`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.push(`Wysłano e-mail do ${recipient}.`);
        router.refresh();
      } else {
        toast.push(data.error ?? "Nie udało się wysłać e-maila.", "error");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-2xl border border-[var(--color-action-100)] bg-white p-5 shadow-[var(--shadow-card)] sm:p-6">
      <div className="flex items-start gap-3">
        <Avatar src={item.politicianPhotoUrl} name={item.politicianFullName} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-[var(--color-ink-950)]">{item.politicianFullName}</p>
              <p className="mt-0.5 text-xs text-[var(--color-ink-400)]">zaakceptowano {item.approvedAt ? formatDate(item.approvedAt) : "—"}</p>
            </div>
            <span className="rounded-md bg-[var(--color-action-50)] px-2 py-1 text-xs font-semibold text-[var(--color-action-700)]">GOTOWE DO WYSŁANIA</span>
          </div>
          <p className="mt-4 text-[15px] font-semibold leading-relaxed text-[var(--color-ink-900)]">{item.content}</p>
          <p className="mt-2 text-xs text-[var(--color-ink-400)]">{item.publicAuthorName}{item.topicName ? ` • ${item.topicName}` : ""}</p>
        </div>
      </div>

      <div className={`mt-5 rounded-xl border p-4 ${recipient ? "border-[var(--color-ink-100)] bg-[var(--color-paper-50)]" : "border-[var(--color-negative-100)] bg-[var(--color-negative-100)]/20"}`}>
        <div className="flex items-center gap-2 text-sm">
          <Mail className="h-4 w-4 text-[var(--color-ink-400)]" />
          <span className="text-[var(--color-ink-500)]">Adres odbiorcy:</span>
          <strong className="break-all text-[var(--color-ink-800)]">{recipient ?? "Brak oficjalnego adresu e-mail"}</strong>
        </div>
      </div>

      <button type="button" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-action-700)]" onClick={() => setPreview((v) => !v)}>
        <ChevronDown className={`h-4 w-4 transition-transform ${preview ? "rotate-180" : ""}`} />
        {preview ? "Ukryj podgląd wiadomości" : "Podejrzyj wiadomość przed wysłaniem"}
      </button>

      {preview ? (
        <div className="mt-3 overflow-hidden rounded-xl border border-[var(--color-ink-100)] bg-white">
          <div className="border-b border-[var(--color-ink-100)] px-4 py-3 text-sm">
            <span className="text-[var(--color-ink-400)]">Temat: </span>
            <strong>Publiczne pytanie w TwojParlament.pl</strong>
          </div>
          <div className="space-y-3 px-4 py-4 text-sm leading-relaxed text-[var(--color-ink-700)]">
            <p>Dzień dobry,</p>
            <p>w serwisie TwojParlament.pl opublikowano publiczne pytanie skierowane do Pana/Pani:</p>
            <p className="rounded-lg border-l-4 border-[var(--color-action-500)] bg-[var(--color-paper-50)] px-4 py-3 font-semibold text-[var(--color-ink-900)]">„{item.content}”</p>
            <p>W wiadomości znajdzie się jednorazowy, bezpieczny przycisk „Odpowiedz na pytanie”.</p>
          </div>
        </div>
      ) : null}

      <label className={`mt-5 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${recipient ? "cursor-pointer border-[var(--color-ink-100)]" : "cursor-not-allowed border-[var(--color-ink-100)] opacity-50"}`}>
        <input type="checkbox" className="mt-0.5 h-4 w-4" checked={confirm} disabled={!recipient || busy} onChange={(e) => setConfirm(e.target.checked)} />
        <span className="text-[var(--color-ink-600)]">
          Sprawdziłem treść i adres. Chcę teraz ręcznie wysłać tę wiadomość do <strong>{item.politicianFullName}</strong>.
        </span>
      </label>

      <Button className="mt-4" onClick={send} disabled={!recipient || !confirm || busy}>
        <Send className="h-4 w-4" /> {busy ? "Wysyłanie…" : "Wyślij e-mail do posła"}
      </Button>
    </div>
  );
}
