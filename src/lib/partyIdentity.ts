export type PartyIdentity = {
  code: string | null;
  color: string;
  softColor: string;
  logoUrl: string | null;
  label: string;
};

const CLUB_COLORS: Record<string, string> = {
  PiS: "#174a8b",
  KO: "#ef7d00",
  Lewica: "#c91f37",
  "PSL-TD": "#2f8a3d",
  PSL: "#2f8a3d",
  Polska2050: "#e0a900",
  "Polska2050-TD": "#e0a900",
  "Polska 2050": "#e0a900",
  Konfederacja: "#16365f",
  Razem: "#7d2248",
  Republikanie: "#2457a7",
  "Wolni Republikanie": "#2457a7",
  Centrum: "#50627d",
  Demokracja: "#5c4eb5",
};

function hexToRgba(hex: string, alpha: number) {
  const normalized = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return `rgba(100,116,139,${alpha})`;
  const r = Number.parseInt(normalized.slice(0, 2), 16);
  const g = Number.parseInt(normalized.slice(2, 4), 16);
  const b = Number.parseInt(normalized.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function getClubColor(shortName?: string | null, fallback?: string | null) {
  if (shortName && CLUB_COLORS[shortName]) return CLUB_COLORS[shortName];
  return fallback && /^#[0-9a-fA-F]{6}$/.test(fallback) ? fallback : "#64748b";
}

export function getClubLogoUrl(shortName?: string | null) {
  if (!shortName) return null;
  return `https://api.sejm.gov.pl/sejm/term10/clubs/${encodeURIComponent(shortName)}/logo`;
}

export function getPartyIdentity(shortName?: string | null, name?: string | null, fallbackColor?: string | null): PartyIdentity {
  const color = getClubColor(shortName, fallbackColor);
  return {
    code: shortName ?? null,
    color,
    softColor: hexToRgba(color, 0.09),
    logoUrl: getClubLogoUrl(shortName),
    label: shortName ?? name ?? "Niezrzeszony",
  };
}
