import type {
  SejmClub,
  SejmCommittee,
  SejmInterpellation,
  SejmMp,
  SejmProceeding,
  SejmVoting,
  SejmVotingStatsRow,
} from "./types";

const API_ROOT = "https://api.sejm.gov.pl/sejm";

async function fetchJson<T>(path: string, attempts = 3): Promise<T> {
  const url = `${API_ROOT}${path}`;
  let lastError: unknown;

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 20_000);
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "TwojParlament/0.2 (+https://twojparlament.pl)",
        },
        cache: "no-store",
        signal: controller.signal,
      }).finally(() => clearTimeout(timeout));

      if (!response.ok) {
        throw new Error(`Sejm API ${response.status} ${response.statusText}: ${url}`);
      }

      return (await response.json()) as T;
    } catch (error) {
      lastError = error;
      if (attempt < attempts) {
        await new Promise((resolve) => setTimeout(resolve, 500 * attempt));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error(`Nie udało się pobrać ${url}`);
}

export function getSejmMpPhotoUrl(term: number, leg: number, mini = false) {
  return `${API_ROOT}/term${term}/MP/${leg}/${mini ? "photo-mini" : "photo"}`;
}

export function getSejmMpSourceUrl(term: number, leg: number) {
  return `${API_ROOT}/term${term}/MP/${leg}`;
}

export function listSejmMps(term: number) {
  return fetchJson<SejmMp[]>(`/term${term}/MP`);
}

export function listSejmClubs(term: number) {
  return fetchJson<SejmClub[]>(`/term${term}/clubs`);
}

export function listSejmCommittees(term: number) {
  return fetchJson<SejmCommittee[]>(`/term${term}/committees`);
}

export function getSejmVotingStats(term: number, leg: number) {
  return fetchJson<SejmVotingStatsRow[]>(`/term${term}/MP/${leg}/votings/stats`);
}


export function listSejmProceedings(term: number) {
  return fetchJson<SejmProceeding[]>(`/term${term}/proceedings`);
}

export function listSejmVotings(term: number, proceeding: number) {
  return fetchJson<SejmVoting[]>(`/term${term}/votings/${proceeding}`);
}

export function getSejmVoting(term: number, proceeding: number, votingNumber: number) {
  return fetchJson<SejmVoting>(`/term${term}/votings/${proceeding}/${votingNumber}`);
}

export function listSejmInterpellations(
  term: number,
  params: { offset?: number; limit?: number; sortBy?: string; modifiedSince?: string } = {},
) {
  const query = new URLSearchParams();
  query.set("offset", String(params.offset ?? 0));
  query.set("limit", String(params.limit ?? 100));
  if (params.sortBy) query.set("sort_by", params.sortBy);
  if (params.modifiedSince) query.set("modifiedSince", params.modifiedSince);
  return fetchJson<SejmInterpellation[]>(`/term${term}/interpellations?${query.toString()}`);
}

export function getSejmVotingSourceUrl(term: number, sitting: number, votingNumber: number) {
  return `${API_ROOT}/term${term}/votings/${sitting}/${votingNumber}`;
}

export function getSejmInterpellationSourceUrl(term: number, num: number) {
  return `${API_ROOT}/term${term}/interpellations/${num}`;
}
