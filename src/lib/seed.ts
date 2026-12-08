import { defaultRubric, emptyState, type State } from "./model";

export const localAccounts = [
  { id: "local-admin", name: "Alex Organizer", admin: true },
  { id: "local-owner", name: "Sam Builder", admin: false },
  { id: "local-member", name: "Robin Maker", admin: false },
  { id: "local-judge", name: "Jordan Reviewer", admin: false },
  { id: "local-publisher", name: "Casey Publisher", admin: false },
] as const;
export function localSeed(now = Date.now()): State {
  const state = emptyState();
  state.users = localAccounts.map((a) => ({
    ...a,
    skills: "",
    interests: "",
    bio: "",
    directory: true,
    active: true,
    sessionVersion: 1,
  }));
  const at = (days: number) => new Date(now + days * 86400000).toISOString();
  state.events.push({
    id: "demo-event",
    organizationId: state.organizationId,
    version: 1,
    title: "Build for better",
    summary:
      "A synthetic practice event. Turn a real problem into a working prototype.",
    description:
      "Explore a challenge, find your collaborators and build something useful. This local event contains synthetic data for development and rehearsal; it is not a live competition.",
    contact: "Contact your event organizer",
    timezone: "Europe/Helsinki",
    visibility: "public",
    invitedUserIds: [],
    status: "published",
    windows: {
      registration: { opensAt: at(-1), closesAt: at(7) },
      building: { opensAt: at(-1), closesAt: at(14) },
      submission: { opensAt: at(-1), closesAt: at(14) },
      judging: { opensAt: at(14), closesAt: at(21) },
    },
    capacity: 100,
    teamLimit: 5,
    approvalRequired: false,
    requireCover: false,
    requireVideo: false,
    challenges: [
      {
        id: "community",
        title: "Stronger communities",
        description: "Help people connect, participate and support each other.",
      },
      {
        id: "sustainability",
        title: "Everyday sustainability",
        description: "Make responsible choices easier and more accessible.",
      },
      {
        id: "accessibility",
        title: "Access for everyone",
        description: "Remove a barrier to learning, work or daily life.",
      },
    ],
    venues: ["Online"],
    questions: [],
    projectQuestions: [],
    consent:
      "I agree to participate respectfully, share only content I can lawfully use, and follow the published event rules.",
    rubric: structuredClone(defaultRubric),
    quorum: 1,
  });
  state.roles = [
    { eventId: "demo-event", userId: "local-admin", role: "organizer" },
    { eventId: "demo-event", userId: "local-admin", role: "chair" },
    { eventId: "demo-event", userId: "local-judge", role: "judge" },
    { eventId: "demo-event", userId: "local-publisher", role: "publisher" },
  ];
  return state;
}
