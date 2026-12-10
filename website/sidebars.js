module.exports = {
  handbook: [
    "getting-started",
    "first-event",
    {
      type: "category", label: "Guides by role", collapsed: false,
      items: ["event-organizer", "participant", "judge", "chair", "publisher"],
    },
    {
      type: "category", label: "Using the platform", collapsed: false,
      items: ["event-lifecycle", "community", "submission-evidence", "scoring-and-awards", "privacy-and-access"],
    },
    {
      type: "category", label: "Help and operations", collapsed: false,
      items: ["troubleshooting", "operations"],
    },
  ],
};
