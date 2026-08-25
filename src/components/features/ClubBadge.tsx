"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { getPartyIdentity } from "@/lib/partyIdentity";

export function ClubBadge({ shortName, name, color, compact = false, showLabel = true, className }: { shortName?: string | null; name?: string | null; color?: string | null; compact?: boolean; showLabel?: boolean; className?: string }) {
  const identity = getPartyIdentity(shortName, name, color); const [logoFailed, setLogoFailed] = useState(false);
  return <span className={cn("inline-flex min-w-0 items-center gap-1.5 text-[var(--color-ink-700)]", compact ? "text-xs" : "text-sm", className)} title={name ?? shortName ?? "Niezrzeszony"}>
    {identity.logoUrl && !logoFailed ? <span className="flex h-5 w-6 shrink-0 items-center justify-center overflow-hidden"><img src={identity.logoUrl} alt="" className="max-h-5 max-w-6 object-contain" onError={() => setLogoFailed(true)} /></span> : <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: identity.color }} />}
    {showLabel ? <span className="truncate font-medium">{identity.label}</span> : null}
  </span>;
}
