// Offsets are UTC days from installation to the first day of registration.
// Projects are the platform's team workspaces; challenges are its event tasks.
export const catalog = [
  {
    slug: "night-stop",
    title: "Night Stop Design Sprint",
    start: 7,
    summary: "Make a late-night transfer easier to navigate.",
    description:
      "A fictional transit cooperative is redesigning its last connection of the evening. Work from a paper timetable and a station plan, then test what a first-time rider can understand without asking for help.",
    task: "Design a missed-connection card",
    brief:
      "Show the last departure, an accessible waiting area and a fallback route on one printable card. Walk a reader through a missed transfer.",
  },
  {
    slug: "seed-library",
    title: "Seed Library Exchange",
    start: 21,
    summary:
      "Help a neighborhood seed library keep rare varieties in circulation.",
    description:
      "Volunteer librarians have packets of seeds but no consistent way to describe them. Build a handoff that a first-time grower can follow from checkout through harvest and return.",
    task: "Prototype a seed passport",
    brief:
      "Track a fictional variety across two growing seasons. Show how to record growing conditions and return seeds without collecting a gardener's address.",
  },
  {
    slug: "repair-bench",
    title: "Repair Bench Weekend",
    start: -4,
    summary: "Turn a box of broken objects into a manageable repair queue.",
    description:
      "A community repair cafe has three workbenches and one intake volunteer. Design a triage process that tells visitors what happens next and helps volunteers prepare the right bench.",
    task: "Route a repair in three questions",
    brief:
      "Try the intake flow with a stuck zipper, a loose chair leg and a torn pocket. Explain how a volunteer handles an item outside their skill set.",
    team: {
      title: "Bench Ticket",
      summary:
        "A tear-off ticket pairs each repair with a bench and a pickup cue.",
      evidence:
        "In our tabletop trial, a visitor kept the numbered stub while the repair card followed the item. The torn pocket and zipper shared a sewing bench; the loose chair leg went to the joinery queue.",
    },
  },
  {
    slug: "quiet-route",
    title: "Quiet Route Lab",
    start: -10,
    summary: "Map a library visit for readers who prefer quieter spaces.",
    description:
      "A fictional library is moving its returns desk next to a busy entrance. Give visitors a choice between the quickest route and a calmer one, without requiring a phone or a personal profile.",
    task: "Build a two-route tactile map",
    brief:
      "Guide a visitor from the entrance to both the returns desk and a quiet seat. Use cues other than color and show where the two routes diverge.",
    team: {
      title: "Folded Paths",
      summary:
        "A pocket map uses ridges and notches to distinguish two routes.",
      evidence:
        "We folded two paper prototypes and traced both routes with eyes closed. Moving the first notch to the entrance made the quiet branch discoverable before the shared corridor.",
    },
  },
  {
    slug: "market-crates",
    title: "Market Crate Relay",
    start: -35,
    summary: "Get reusable crates back to market stalls without a deposit app.",
    description:
      "At the end of market day, crates are often at the wrong stall. Prototype a return system that works when the network is down and the original stallholder has already left.",
    task: "Reconcile the last crate",
    brief:
      "Run a mock exchange among three stalls. Demonstrate a normal return, a mismatched token and an unclaimed crate at closing time.",
    team: {
      title: "Crate Chorus",
      summary:
        "Paired shape tokens let neighboring stalls reconcile crate returns.",
      evidence:
        "In a twelve-crate rehearsal, volunteers matched the paired tokens at closing time. One unmatched triangle went onto a shared exception board rather than being counted as a return.",
    },
  },
] as const;
