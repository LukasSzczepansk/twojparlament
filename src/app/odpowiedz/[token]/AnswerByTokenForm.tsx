"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Textarea } from "@/components/ui/primitives";

export function AnswerByTokenForm({ token }: { token: string }) {
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const answer = content.trim();
    if (answer.length < 10) {
      setError("Odpowiedź powinna mieć co najmniej 10 znaków.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/public-answer/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: answer }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Nie udało się opublikować odpowiedzi.");
        return;
      }
      router.push(`/pytanie/${data.questionId}`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6">
      <label htmlFor="answer" className="text-sm font-semibold text-[var(--color-ink-800)]">
        Odpowiedź
      </label>
      <Textarea
        id="answer"
        rows={9}
        maxLength={8000}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="mt-2 text-[15px] leading-relaxed"
        placeholder="Wpisz odpowiedź, która zostanie publicznie opublikowana przy pytaniu…"
      />
      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-[var(--color-ink-400)]">
        <span>Po publikacji odpowiedź będzie widoczna publicznie.</span>
        <span>{content.length}/8000</span>
      </div>
      {error ? <p className="mt-3 text-sm text-[var(--color-negative-600)]">{error}</p> : null}
      <div className="mt-5 rounded-xl border border-[var(--color-ink-100)] bg-[var(--color-paper-50)] p-4 text-sm leading-relaxed text-[var(--color-ink-600)]">
        Ten link dotyczy wyłącznie jednego pytania. Po opublikowaniu odpowiedzi zostanie wykorzystany i nie będzie można użyć go ponownie.
      </div>
      <Button type="submit" size="lg" className="mt-5 w-full sm:w-auto" disabled={busy}>
        {busy ? "Publikowanie…" : "Opublikuj odpowiedź"}
      </Button>
    </form>
  );
}
