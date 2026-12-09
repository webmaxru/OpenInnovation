export type Window = { opensAt: string; closesAt: string };
export type Role = "organizer" | "chair" | "judge" | "publisher";
export type User = {
  id: string;
  name: string;
  skills: string;
  interests: string;
  bio: string;
  directory: boolean;
  admin: boolean;
  active: boolean;
  sessionVersion: number;
};
export type Question = {
  id: string;
  label: string;
  kind: "text" | "longtext" | "select" | "multiselect" | "checkbox" | "url";
  required: boolean;
  options: string[];
};
export type Answers = Record<string, string | string[] | boolean>;
export type Criterion = { id: string; title: string; weight: number };
export type Event = {
  id: string;
  organizationId: string;
  version: number;
  title: string;
  summary: string;
  description: string;
  contact: string;
  timezone: string;
  visibility: "public" | "organization" | "invitation";
  invitedUserIds: string[];
  status: "draft" | "published" | "archived";
  windows: Record<
    "registration" | "building" | "submission" | "judging",
    Window
  >;
  capacity: number;
  teamLimit: number;
  approvalRequired: boolean;
  requireCover: boolean;
  requireVideo: boolean;
  challenges: { id: string; title: string; description: string }[];
  venues: string[];
  questions: Question[];
  projectQuestions: Question[];
  consent: string;
  rubric: Criterion[];
  quorum: number;
};
export type Registration = {
  id: string;
  eventId: string;
  userId: string;
  version: number;
  status:
    | "draft"
    | "confirmed"
    | "pending"
    | "waitlisted"
    | "withdrawn"
    | "rejected"
    | "suspended";
  modes: ("participant" | "advisor")[];
  invitations: boolean;
  venue: string;
  answers: Answers;
  policyVersion: number;
  consent: string;
  createdAt: string;
};
export type ProjectContent = {
  title: string;
  summary: string;
  description: string;
  challengeId: string;
  tags: string[];
  repositoryUrl: string;
  demoUrl: string;
  transcript: string;
  assetIds: string[];
  answers: Answers;
};
export type Membership = { userId: string; role: "owner" | "member" };
export type Project = {
  id: string;
  eventId: string;
  version: number;
  content: ProjectContent;
  published: ProjectContent | null;
  members: Membership[];
  recruiting: boolean;
  deleted: boolean;
  sourceIdeaId?: string;
  officialSnapshotId: string | null;
  history: {
    version: number;
    content: ProjectContent;
    editor: string;
    at: string;
  }[];
};
export type Relationship = {
  id: string;
  projectId: string;
  userId: string;
  kind: "invitation" | "request";
  role: "owner" | "member";
  state: "pending" | "accepted" | "declined" | "withdrawn";
  expiresAt: string;
};
export type Asset = {
  id: string;
  projectId: string;
  name: string;
  contentType: "image/webp" | "video/mp4";
  size: number;
  sha256: string;
  duration: number;
  createdAt: string;
};
export type Snapshot = {
  id: string;
  eventId: string;
  projectId: string;
  number: number;
  projectVersion: number;
  policyVersion: number;
  content: ProjectContent;
  members: (Membership & { name: string })[];
  assets: Asset[];
  challenge: Event["challenges"][number];
  submittedBy: string;
  submittedAt: string;
  hash: string;
};
export type Assignment = {
  id: string;
  eventId: string;
  snapshotId: string;
  judgeId: string;
  rubric: Criterion[];
  version: number;
  status: "assigned" | "draft" | "finalized" | "conflict" | "excluded";
  scores: Record<string, number | null>;
  feedback: string;
  note: string;
  history: {
    scores: Record<string, number | null>;
    feedback: string;
    at: string;
    reason: string;
  }[];
};
export type ResultSet = {
  id: string;
  eventId: string;
  version: number;
  evidenceHash: string;
  placements: { snapshotId: string; award: string; place: number }[];
  reason: string;
  createdBy: string;
  approvedBy: string | null;
  publishedAt: string | null;
  embargoAt: string;
};
export type Idea = {
  id: string;
  eventId: string;
  userId: string;
  version: number;
  title: string;
  description: string;
  tags: string[];
};
export type Comment = {
  id: string;
  eventId: string;
  targetId: string;
  userId: string;
  text: string;
  at: string;
  hidden: boolean;
};
export type Session = {
  id: string;
  eventId: string;
  version: number;
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  location: string;
  url: string;
  capacity: number;
  cancelled: boolean;
};
export type Survey = {
  id: string;
  eventId: string;
  version: number;
  title: string;
  questions: Question[];
  closesAt: string;
  published: boolean;
};
export type TourStep = { title: string; body: string; href: string };
export type TourPersona = {
  userId: string;
  name: string;
  role: string;
  blurb: string;
  steps: TourStep[];
};
// The demo package: fictional records plus the tour that explains them.
// `digest` seals the records; the manifest itself is not part of the digest.
export type DemoInstall = {
  ids: string[];
  digest: string;
  installedOn?: string;
  tour?: { personas: TourPersona[] };
};
export type State = {
  schemaVersion: 1;
  revision: number;
  organizationId: string;
  demoFixtureInstall?: DemoInstall;
  users: User[];
  roles: { eventId: string; userId: string; role: Role }[];
  events: Event[];
  registrations: Registration[];
  projects: Project[];
  relationships: Relationship[];
  assets: Asset[];
  snapshots: Snapshot[];
  assignments: Assignment[];
  results: ResultSet[];
  ideas: Idea[];
  comments: Comment[];
  reactions: { targetId: string; userId: string; kind: "like" | "bookmark" }[];
  sessions: Session[];
  rsvps: {
    sessionId: string;
    userId: string;
    status: "confirmed" | "waitlisted";
    at: string;
  }[];
  surveys: Survey[];
  responses: {
    surveyId: string;
    userId: string;
    version: number;
    answers: Answers;
    at: string;
  }[];
  notifications: {
    id: string;
    userId: string;
    eventId: string;
    text: string;
    href: string;
    read: boolean;
    at: string;
  }[];
  audit: {
    id: string;
    eventId: string;
    actor: string;
    action: string;
    targetId: string;
    reason: string;
    at: string;
  }[];
  operations: {
    key: string;
    actor: string;
    digest: string;
    result: CommandResult;
    at: string;
  }[];
};
export type CommandResult = { id: string; message: string };
export const defaultRubric: Criterion[] = [
  { id: "problem", title: "Problem and beneficiary clarity", weight: 20 },
  { id: "usefulness", title: "Expected usefulness", weight: 25 },
  { id: "approach", title: "Distinctiveness of approach", weight: 20 },
  { id: "evidence", title: "Delivery evidence", weight: 25 },
  { id: "responsibility", title: "Responsible next steps", weight: 10 },
];
export function emptyState(): State {
  return {
    schemaVersion: 1,
    revision: 0,
    organizationId: "openinnovation",
    users: [],
    roles: [],
    events: [],
    registrations: [],
    projects: [],
    relationships: [],
    assets: [],
    snapshots: [],
    assignments: [],
    results: [],
    ideas: [],
    comments: [],
    reactions: [],
    sessions: [],
    rsvps: [],
    surveys: [],
    responses: [],
    notifications: [],
    audit: [],
    operations: [],
  };
}
