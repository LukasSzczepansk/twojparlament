"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, EmptyState, Textarea } from "@/components/ui/primitives";
import { QuestionStatusBadge } from "@/components/features/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { timeAgo } from "@/lib/utils";

type PanelQuestion = {
  id: string;
  content: string;
  status: string;
  publicAuthorName: string;
  submittedAt: Date;
  sentAt: Date | null;
  topicName: string | null;
};

export function PanelQuestionList({ questions }: { questions: PanelQuestion[] }) {
  const pending = questions.filter((q) => q.status === "sent_to_politician");
  const answered = questions.filter((q) => q.status === "answered");

  if (questions.length === 0) {
    return <EmptyState title="Nie masz jeszcze żadnych pytań" description="Gdy obywatele zadadzą Ci pytanie, pojawi się ono tutaj." />;
  }

  return (
    <div className="flex flex-col gap-10">
      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-ink-500)]">Oczekujące ({pending.length})</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-[var(--color-ink-500)]">Brak oczekujących pytań. 🎉</p>
        ) : (
          <div className="flex flex-col gap-4">
            {pending.map((q) => (
              <QuestionPanelCard key={q.id} question={q} />
            ))}
          </div>
        )}
      </section>

      {answered.length > 0 ? (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-[var(--color-ink-500)]">Odpowiedziane ({answered.length})</h2>
          <div className="flex flex-col gap-3">
            {answered.map((q) => (
              <div key={q.id} className="rounded-xl border border-[var(--color-ink-100)] bg-white p-4">
                <QuestionStatusBadge status={q.status} />
                <p className="mt-2 text-sm font-medium text-[var(--color-ink-900)]">{q.content}</p>
                <p className="mt-1 text-xs text-[var(--color-ink-500)]">
                  {q.publicAuthorName} • {timeAgo(q.submittedAt)}
                </p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}

function QuestionPanelCard({ question }: { question: PanelQuestion }) {
  const [answer, setAnswer] = useState("");
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();
  const toast = useToast();

  async function submit() {
    if (answer.trim().length < 5) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/answers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: question.id, content: answer }),
      });
      if (res.ok) {
        toast.push("Odpowiedź opublikowana.");
        router.refresh();
      } else {
        const data = await res.json().catch(() => ({}));
        toast.push(data.error ?? "Nie udało się opublikować odpowiedzi.", "error");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-[var(--color-ink-100)] bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <QuestionStatusBadge status={question.status} submittedAt={question.submittedAt} />
        {question.topicName ? <span className="text-xs text-[var(--color-ink-400)]">{question.topicName}</span> : null}
      </div>
      <p className="mt-2 text-[15px] font-medium text-[var(--color-ink-900)]">{question.content}</p>
      <p className="mt-1 text-xs text-[var(--color-ink-500)]">
        {question.publicAuthorName} • zadano {timeAgo(question.submittedAt)}
      </p>

      {!open ? (
        <Button size="sm" className="mt-3" onClick={() => setOpen(true)}>
          Odpowiedz
        </Button>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <Textarea rows={4} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Treść odpowiedzi…" />
          {answer.trim().length > 0 ? (
            <div className="rounded-lg bg-[var(--color-paper-50)] p-3 text-sm text-[var(--color-ink-700)]">
              <p className="mb-1 text-xs font-semibold uppercase text-[var(--color-ink-400)]">Podgląd</p>
              {answer}
            </div>
          ) : null}
          <div className="flex gap-2">
            <Button size="sm" onClick={submit} disabled={submitting}>
              {submitting ? "Publikowanie…" : "Opublikuj odpowiedź"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>
              Anuluj
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
