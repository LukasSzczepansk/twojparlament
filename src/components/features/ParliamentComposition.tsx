import { getPartyIdentity } from "@/lib/partyIdentity";

export type CompositionItem = {
  partyName: string | null;
  partyShortName: string | null;
  partyColor: string | null;
  seats: number;
};

const ROW_SEATS = [30, 34, 38, 42, 46, 50, 54, 58, 62, 46];

function createSeatPoints(totalSeats: number) {
  const points: Array<{ x: number; y: number }> = [];
  const cx = 300;
  const cy = 268;
  const minRadius = 70;
  const maxRadius = 228;
  const start = (200 * Math.PI) / 180;
  const end = (340 * Math.PI) / 180;

  ROW_SEATS.forEach((count, row) => {
    const radius = minRadius + (row / (ROW_SEATS.length - 1)) * (maxRadius - minRadius);
    for (let i = 0; i < count; i += 1) {
      if (points.length >= totalSeats) break;
      const t = count === 1 ? 0.5 : i / (count - 1);
      const angle = start + (end - start) * t;
      points.push({ x: cx + radius * Math.cos(angle), y: cy + radius * Math.sin(angle) });
    }
  });

  return points.slice(0, totalSeats);
}

export function ParliamentComposition({ items }: { items: CompositionItem[] }) {
  const normalized = items
    .filter((item) => item.seats > 0)
    .sort((a, b) => (a.partyShortName ?? "ZZZ").localeCompare(b.partyShortName ?? "ZZZ", "pl"));
  const total = normalized.reduce((sum, item) => sum + item.seats, 0);
  const points = createSeatPoints(total);
  const seatColors = normalized.flatMap((item) => {
    const identity = getPartyIdentity(item.partyShortName, item.partyName, item.partyColor);
    return Array.from({ length: item.seats }, () => identity.color);
  });

  return (
    <div className="rounded-[6px] border border-[var(--color-ink-200)] bg-white p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-ink-400)]">Skład Sejmu</p>
          <h2 className="mt-1 text-[18px] font-semibold tracking-[-.02em] sm:text-xl text-[var(--color-ink-950)]">460 mandatów w jednym widoku</h2>
          <p className="mt-1 text-[12px] leading-5 text-[var(--color-ink-500)] sm:text-sm">Kolory odpowiadają bieżącej przynależności klubowej w danych Sejmu.</p>
        </div>
        <span className="text-sm font-semibold text-[var(--color-ink-500)]">{total} aktywnych posłów</span>
      </div>

      <div className="mt-4 overflow-hidden rounded-[4px] bg-[var(--color-paper-50)] px-2 pt-2">
        <svg viewBox="0 0 600 285" role="img" aria-label="Wizualizacja składu Sejmu" className="mx-auto block h-auto w-full max-w-[720px]">
          {points.map((point, index) => (
            <circle
              key={`${point.x}-${point.y}-${index}`}
              cx={point.x}
              cy={point.y}
              r="3.15"
              fill={seatColors[index] ?? "#94a3b8"}
              opacity="0.94"
            />
          ))}
          <text x="300" y="244" textAnchor="middle" className="fill-[var(--color-ink-950)] text-[24px] font-bold">{total}</text>
          <text x="300" y="265" textAnchor="middle" className="fill-[var(--color-ink-500)] text-[11px] font-semibold uppercase tracking-wider">posłów</text>
        </svg>
      </div>

      <div className="mt-5 grid gap-x-5 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
        {normalized.map((item) => {
          const identity = getPartyIdentity(item.partyShortName, item.partyName, item.partyColor);
          return (
            <div key={item.partyShortName ?? item.partyName ?? "independent"} className="flex min-w-0 items-center gap-2.5 text-sm">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: identity.color }} />
              <span className="min-w-0 flex-1 truncate font-medium text-[var(--color-ink-700)]">{item.partyShortName ?? item.partyName ?? "Niezrzeszeni"}</span>
              <span className="font-bold tabular-nums text-[var(--color-ink-950)]">{item.seats}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
