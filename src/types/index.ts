export type UserRole = "citizen" | "politician" | "moderator" | "admin";

export type QuestionStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "sent_to_politician"
  | "answered"
  | "rejected"
  | "archived";

export type VoteChoice = "za" | "przeciw" | "wstrzymal" | "nieobecny";

export type InstitutionKind = "sejm" | "senat" | "parlament_europejski" | "rzad" | "samorzad";

export type AuthorDisplayMode = "full_name" | "first_name_initial" | "anonymous";

export type SessionUser = {
  id: string;
  email: string;
  name: string | null;
  role: UserRole;
};
