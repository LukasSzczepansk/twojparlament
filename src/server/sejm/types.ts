export type SejmMp = {
  id: number;
  firstName: string;
  secondName?: string | null;
  lastName: string;
  firstLastName: string;
  lastFirstName?: string;
  accusativeName?: string;
  genitiveName?: string;
  active: boolean;
  email?: string | null;
  club?: string | null;
  birthDate?: string | null;
  birthLocation?: string | null;
  profession?: string | null;
  districtName?: string | null;
  districtNum?: number | null;
  educationLevel?: string | null;
  numberOfVotes?: number | null;
  voivodeship?: string | null;
};

export type SejmClub = {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  fax?: string;
  membersCount?: number;
};

export type SejmCommitteeMember = {
  id: number;
  lastFirstName: string;
  function?: string | null;
  mandateExpired?: string | null;
  club?: string | null;
};

export type SejmCommittee = {
  code: string;
  name: string;
  nameGenitive?: string;
  type?: string;
  members: SejmCommitteeMember[];
};

export type SejmVotingStatsRow = {
  sitting: number;
  date: string;
  numVotings: number;
  numVoted: number;
  numMissed: number;
  absenceExcuse?: boolean;
};

export type SyncedCommittee = {
  code: string;
  name: string;
  function: string | null;
  type: string | null;
};

export type SejmProceeding = {
  number: number;
  title: string;
  dates?: string[];
  current?: boolean;
};

export type SejmVotingLink = {
  href: string;
  rel: string;
};

export type SejmVotingVote = {
  MP: number;
  club?: string | null;
  firstName?: string;
  secondName?: string | null;
  lastName?: string;
  vote: string;
};

export type SejmVoting = {
  term: number;
  sitting: number;
  sittingDay?: number | null;
  votingNumber: number;
  yes?: number | null;
  no?: number | null;
  abstain?: number | null;
  present?: number | null;
  againstAll?: number | null;
  notParticipating?: number | null;
  totalVoted?: number | null;
  date: string;
  title: string;
  description?: string | null;
  topic?: string | null;
  kind?: string | null;
  majorityType?: string | null;
  majorityVotes?: number | null;
  links?: SejmVotingLink[];
  votes?: SejmVotingVote[];
};

export type SejmInterpellation = {
  term: number;
  num: number;
  title: string;
  from?: string[];
  receiptDate?: string | null;
  sentDate?: string | null;
  lastModified?: string | null;
  recipientDetails?: Array<{ name?: string | null; sent?: string | null; answerDelayedDays?: number | null }>;
  replies?: Array<{ key?: string; from?: string; receiptDate?: string | null }>;
  links?: Array<{ href: string; rel: string }>;
};
