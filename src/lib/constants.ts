export const SITE_NAME = "Twój Parlament";
export const SITE_DOMAIN = "TwojParlament.pl";
export const SITE_TAGLINE = "Sprawdź, zapytaj, obserwuj.";

export const QUESTION_TOPICS = [
  { slug: "gospodarka", name: "Gospodarka" },
  { slug: "podatki", name: "Podatki" },
  { slug: "mieszkalnictwo", name: "Mieszkalnictwo" },
  { slug: "zdrowie", name: "Zdrowie" },
  { slug: "edukacja", name: "Edukacja" },
  { slug: "transport", name: "Transport" },
  { slug: "bezpieczenstwo", name: "Bezpieczeństwo" },
  { slug: "polityka-zagraniczna", name: "Polityka zagraniczna" },
  { slug: "srodowisko", name: "Środowisko" },
  { slug: "sprawy-lokalne", name: "Sprawy lokalne" },
  { slug: "inne", name: "Inne" },
] as const;

export const QUESTION_STATUS_LABEL: Record<string, string> = {
  draft: "Wersja robocza",
  submitted: "Oczekuje na moderację",
  under_review: "W trakcie moderacji",
  approved: "Zaakceptowane — czeka na wysłanie",
  sent_to_politician: "Oczekuje na odpowiedź",
  answered: "Odpowiedziano",
  rejected: "Odrzucone",
  archived: "Zarchiwizowane",
};

export const VOTE_CHOICE_LABEL: Record<string, string> = {
  za: "Za",
  przeciw: "Przeciw",
  wstrzymal: "Wstrzymał się",
  nieobecny: "Nieobecny",
  obecny: "Obecny",
  glos_wazny: "Głos ważny",
  przeciw_wszystkim: "Przeciw wszystkim",
};

export const INSTITUTION_LABEL: Record<string, string> = {
  sejm: "Sejm",
  senat: "Senat",
  parlament_europejski: "Parlament Europejski",
  rzad: "Rząd",
  samorzad: "Samorząd",
};

export const MIN_QUESTIONS_FOR_RANKING = 5;

export const DISPLAY_MODE_LABEL: Record<string, string> = {
  full_name: "Imię i nazwisko",
  first_name_initial: "Imię i inicjał nazwiska",
  anonymous: "Anonimowo",
};
