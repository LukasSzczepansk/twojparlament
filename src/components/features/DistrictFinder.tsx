"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Input } from "@/components/ui/primitives";

type District = { id: string; name: string; number: number | null; voivodeship: string | null };

export function DistrictFinder() {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<District[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!term.trim()) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/district-lookup?q=${encodeURIComponent(term)}`);
      const data = await res.json();
      setResults(data.districts ?? []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
        <Input
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="np. Rzeszów lub podkarpackie"
          aria-label="Wpisz miejscowość lub województwo"
        />
        <Button type="submit" disabled={loading} className="shrink-0">
          Sprawdź
        </Button>
      </form>

      {results !== null ? (
        <div className="mt-4">
          {results.length === 0 ? (
            <p className="text-sm text-[var(--color-ink-500)]">
              Nie znaleźliśmy okręgu dla tej frazy. Spróbuj wpisać nazwę miejscowości lub województwa.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {results.map((d) => (
                <Link
                  key={d.id}
                  href={`/politycy?okreg=${d.id}`}
                  className="flex items-center justify-between rounded-lg border border-[var(--color-ink-200)] bg-white px-4 py-3 text-sm hover:border-[var(--color-brand-400)]"
                >
                  <span>
                    Twój okręg wyborczy: <strong>{d.number ?? "—"}</strong> — {d.name}
                  </span>
                  <span className="text-[var(--color-brand-700)]">Zobacz posłów →</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
