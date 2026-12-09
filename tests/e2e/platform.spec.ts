import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { SignJWT } from "jose";
import sharp from "sharp";
import type { Command } from "../../src/lib/commands";
import type { PlatformView } from "../../src/lib/domain";
import { defaultRubric, type Event } from "../../src/lib/model";

const origin = "http://localhost:3100";
test("expired and invalid sign-in callbacks recover without exposing callback parameters", async ({
  page,
  context,
}) => {
  const expired = await new SignJWT({
    verifier: "synthetic",
    state: "synthetic",
    nonce: "synthetic",
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("openinnovation")
    .setAudience("login")
    .setExpirationTime(1)
    .sign(
      new TextEncoder().encode(
        "local-e2e-only-not-a-production-secret-64-characters-long-test-value",
      ),
    );
  for (const token of ["", "invalid-cookie", expired]) {
    await context.clearCookies();
    if (token) {
      await context.addCookies([
        { name: "oi-login", value: token, url: origin, httpOnly: true },
      ]);
    }
    const response = await page.request.get(
      "/api/auth/callback?code=synthetic-secret&state=synthetic-state",
      { maxRedirects: 0 },
    );
    expect(response.status()).toBe(303);
    expect(response.headers().location).toBe(`${origin}/login?error=expired`);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["referrer-policy"]).toBe("no-referrer");
    await page.goto(response.headers().location);
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "start a fresh sign-in",
    );
    await expect(
      page.getByRole("link", { name: "Continue with Microsoft" }),
    ).toHaveAttribute("href", "/api/auth/login");
    expect(await page.content()).not.toContain("synthetic-secret");
    expect((await context.cookies()).some((c) => c.name === "oi-login")).toBe(
      false,
    );
  }
});
async function signIn(page: Page, name: string) {
  await page.goto("/login");
  await page.getByRole("button", { name, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your next move" }),
  ).toBeVisible();
}
async function state(page: Page): Promise<PlatformView> {
  const response = await page.request.get("/api/platform");
  expect(response.ok()).toBeTruthy();
  return response.json();
}
async function command(page: Page, command: Command) {
  const response = await page.request.post("/api/platform", {
    headers: { Origin: origin },
    data: { key: randomUUID(), command },
  });
  const body = await response.json();
  expect(response.ok(), JSON.stringify(body)).toBeTruthy();
  return body as { id: string; message: string };
}
function newEvent(title: string) {
  const now = Date.now();
  const at = (delta: number) => new Date(now + delta).toISOString();
  return {
    title,
    summary: "Synthetic end-to-end event",
    description:
      "Practice a complete innovation event with synthetic accounts and evidence.",
    contact: "Synthetic test organizer",
    timezone: "Europe/Helsinki",
    visibility: "public" as const,
    invitedUserIds: [],
    windows: {
      registration: { opensAt: at(-86400000), closesAt: at(86400000) },
      building: { opensAt: at(-86400000), closesAt: at(86400000) },
      submission: { opensAt: at(-86400000), closesAt: at(86400000) },
      judging: { opensAt: at(86400000), closesAt: at(172800000) },
    },
    capacity: 20,
    teamLimit: 4,
    approvalRequired: false,
    requireCover: true,
    requireVideo: false,
    challenges: [
      {
        id: "impact",
        title: "Community impact",
        description: "Solve a real community problem.",
      },
    ],
    venues: ["Online"],
    questions: [],
    projectQuestions: [],
    consent: "I agree to the synthetic event participation policy.",
    rubric: defaultRubric,
    quorum: 1,
  };
}
test("participant to independent judging to approved results, with private drafts and frozen evidence", async ({
  browser,
}) => {
  const adminContext = await browser.newContext();
  const ownerContext = await browser.newContext();
  const judgeContext = await browser.newContext();
  const publisherContext = await browser.newContext();
  const memberContext = await browser.newContext();
  const admin = await adminContext.newPage();
  const owner = await ownerContext.newPage();
  const judge = await judgeContext.newPage();
  const publisher = await publisherContext.newPage();
  const teammate = await memberContext.newPage();
  await signIn(admin, "Alex Organizer");
  const eventData = newEvent(`Lifecycle ${randomUUID().slice(0, 8)}`);
  const created = await command(admin, {
    type: "event.create",
    data: eventData,
  });
  const eventId = created.id;
  for (const [userId, role] of [
    ["local-admin", "chair"],
    ["local-judge", "judge"],
    ["local-publisher", "publisher"],
  ] as const) {
    await command(admin, {
      type: "role.set",
      eventId,
      userId,
      role,
      enabled: true,
      reason: "Appoint synthetic lifecycle role",
    });
  }
  await admin.goto(`/events/${eventId}/manage`);
  admin.on("dialog", (d) => d.accept());
  await admin
    .getByRole("button", { name: "Publish event", exact: true })
    .click();
  await expect(admin.getByRole("status")).toContainText("Event published");
  await signIn(owner, "Sam Builder");
  await owner.goto(`/events/${eventId}/register`);
  await owner.getByRole("checkbox", { name: /I accept the event/ }).check();
  await owner.getByRole("button", { name: "Confirm registration" }).click();
  await expect(owner.getByRole("status")).toContainText(
    "Registration confirmed",
  );
  await signIn(teammate, "Robin Maker");
  await teammate.goto(`/events/${eventId}/register`);
  await teammate.getByRole("checkbox", { name: /I accept the event/ }).check();
  await teammate.getByRole("button", { name: "Confirm registration" }).click();
  await expect(teammate.getByRole("status")).toContainText(
    "Registration confirmed",
  );
  await owner.goto(`/events/${eventId}/projects/new`);
  await owner
    .getByLabel("Project title", { exact: false })
    .fill("Neighborhood energy commons");
  await owner.getByLabel("Primary challenge").selectOption("impact");
  await owner
    .getByLabel("Short summary")
    .fill("A working prototype for shared energy decisions.");
  const officialDescription =
    "This functional prototype helps neighbors understand shared energy consumption and test practical ways to reduce waste.";
  await owner
    .getByLabel("Problem, solution & evidence")
    .fill(officialDescription);
  await owner.getByRole("button", { name: "Create private project" }).click();
  await expect(owner).toHaveURL(/\/projects\/[a-f0-9-]+$/);
  const projectId = owner.url().split("/").at(-1) ?? "";
  expect(
    (await state(teammate)).projects.some((p) => p.id === projectId),
  ).toBeFalsy();
  expect(
    (await state(admin)).projects.some((p) => p.id === projectId),
  ).toBeFalsy();
  const png = await sharp({
    create: { width: 320, height: 180, channels: 3, background: "#136b4b" },
  })
    .png()
    .toBuffer();
  await owner.getByLabel(/Upload image or MP4/).setInputFiles({
    name: "synthetic-cover.png",
    mimeType: "image/png",
    buffer: png,
  });
  await expect(
    owner.getByText(
      "Media processed. Save the workspace to include new uploads in your project.",
    ),
  ).toBeVisible();
  await owner.getByRole("checkbox", { name: /Accept requests/ }).check();
  await owner
    .getByRole("button", { name: "Save workspace", exact: true })
    .click();
  await expect(owner.getByRole("status")).toContainText("Changes saved");
  await owner
    .getByLabel("Invite an available participant")
    .selectOption("local-member");
  await owner.getByRole("button", { name: "Send invitation" }).click();
  await expect(owner.getByRole("status")).toContainText("invitation sent");
  await teammate.goto("/dashboard");
  await teammate.getByRole("button", { name: "Accept", exact: true }).click();
  await expect(teammate.getByRole("status")).toContainText("Team accepted");
  await owner.reload();
  await owner
    .getByRole("button", { name: "Publish project page", exact: true })
    .click();
  await expect(owner.getByRole("status")).toContainText(
    "not an official submission",
  );
  owner.on("dialog", (d) => d.accept());
  await owner
    .getByRole("button", { name: "Submit official version", exact: true })
    .click();
  await expect(
    owner.getByRole("heading", { name: "Official submission receipt" }),
  ).toBeVisible();
  const ownerState = await state(owner);
  const snapshot = ownerState.snapshots.find((s) => s.projectId === projectId);
  expect(snapshot).toBeTruthy();
  if (!snapshot) throw new Error("Missing receipt");
  await owner
    .getByLabel("Problem, solution & evidence")
    .fill(
      "Live draft changed after submission. This newer description must not reach the assigned judge or replace the official evidence.",
    );
  await owner
    .getByRole("button", { name: "Save workspace", exact: true })
    .click();
  await expect(owner.getByRole("status")).toContainText("Changes saved");
  await expect(
    owner.getByText(/Your workspace has changed since official version/),
  ).toBeVisible();
  const latestEvent = (await state(admin)).events.find(
    (e) => e.id === eventId,
  ) as Event;
  const past = new Date(Date.now() - 2000).toISOString();
  await command(admin, {
    type: "event.save",
    eventId,
    version: latestEvent.version,
    data: {
      ...eventData,
      windows: {
        ...eventData.windows,
        submission: { ...eventData.windows.submission, closesAt: past },
        judging: {
          opensAt: past,
          closesAt: new Date(Date.now() + 86400000).toISOString(),
        },
      },
    },
    reason: "Close the synthetic submission phase and start judging",
  });
  await admin.goto(`/events/${eventId}/judging`);
  await admin
    .getByLabel("Active official submission")
    .selectOption(snapshot.id);
  await admin.getByLabel("Appointed judge").selectOption("local-judge");
  await admin.getByRole("button", { name: "Assign official snapshot" }).click();
  await expect(admin.getByRole("status")).toContainText("immutable snapshot");
  await signIn(judge, "Jordan Reviewer");
  await judge.goto(`/events/${eventId}/judging`);
  await judge
    .getByRole("button", { name: /Neighborhood energy commons/ })
    .click();
  await expect(
    judge.getByText(officialDescription, { exact: true }),
  ).toBeVisible();
  await expect(
    judge.getByText(/Live draft changed after submission/),
  ).toHaveCount(0);
  for (const criterion of defaultRubric)
    await judge
      .getByLabel(`${criterion.title} (${criterion.weight}%)`)
      .selectOption("4");
  await judge
    .getByLabel("Evidence-based rationale")
    .fill(
      "The working evidence demonstrates clear value and responsible next steps.",
    );
  await judge.getByLabel("Save mode").selectOption("finalize");
  await judge.getByRole("button", { name: "Save review", exact: true }).click();
  await expect(judge.getByRole("status")).toContainText("finalized");
  await admin.reload();
  await expect(admin.getByText("75.00", { exact: true })).toBeVisible();
  await admin
    .getByLabel("Award rationale and tie decisions")
    .fill(
      "Independent evidence supports this community impact award. There are no tied entries.",
    );
  await admin
    .getByRole("button", { name: "Create private result proposal" })
    .click();
  await expect(admin.getByRole("status")).toContainText(
    "independent publisher",
  );
  await owner.goto(`/events/${eventId}/results`);
  await expect(
    owner.getByRole("heading", { name: "Results are not published yet" }),
  ).toBeVisible();
  expect((await state(owner)).proposals).toEqual([]);
  await signIn(publisher, "Casey Publisher");
  await publisher.goto(`/events/${eventId}/judging`);
  publisher.on("dialog", (d) => d.accept());
  await publisher
    .getByRole("button", { name: "Approve exact version" })
    .click();
  await expect(publisher.getByRole("status")).toContainText("remains private");
  await publisher
    .getByRole("button", { name: "Publish approved results" })
    .click();
  await expect(publisher.getByRole("status")).toContainText(
    "results published",
  );
  await owner.reload();
  await expect(
    owner.getByRole("heading", { name: "Neighborhood energy commons" }),
  ).toBeVisible();
  await expect(
    owner.getByText("Innovation award", { exact: true }),
  ).toBeVisible();
  for (const context of [
    adminContext,
    ownerContext,
    judgeContext,
    publisherContext,
    memberContext,
  ])
    await context.close();
});
test("API rejects cross-site mutation, privilege escalation and unauthorized media/export reads", async ({
  page,
}) => {
  await signIn(page, "Sam Builder");
  const cross = await page.request.post("/api/platform", {
    headers: { Origin: "https://attacker.example" },
    data: {
      key: randomUUID(),
      command: {
        type: "profile.save",
        name: "Injected",
        skills: "",
        interests: "",
        bio: "",
        directory: false,
      },
    },
  });
  expect(cross.status()).toBe(403);
  const escalation = await page.request.post("/api/platform", {
    headers: { Origin: origin },
    data: {
      key: randomUUID(),
      command: {
        type: "role.set",
        eventId: "demo-event",
        userId: "local-owner",
        role: "organizer",
        enabled: true,
        reason: "Unauthorized role request",
      },
    },
  });
  expect(escalation.status()).toBe(403);
  expect(
    (await page.request.get("/api/events/demo-event/export")).status(),
  ).toBe(403);
  expect((await page.request.get(`/api/assets/${randomUUID()}`)).status()).toBe(
    404,
  );
});
test("community flow covers idea conversion, private bookmarks, comments, schedule waitlists and survey", async ({
  browser,
}) => {
  const adminContext = await browser.newContext();
  const participantContext = await browser.newContext();
  const admin = await adminContext.newPage();
  const participant = await participantContext.newPage();
  await signIn(admin, "Alex Organizer");
  const data = newEvent(`Community ${randomUUID().slice(0, 6)}`);
  data.requireCover = false;
  const event = await command(admin, { type: "event.create", data });
  await command(admin, {
    type: "event.publish",
    eventId: event.id,
    version: 1,
  });
  const session = await command(admin, {
    type: "session.save",
    eventId: event.id,
    version: 0,
    title: "Prototype clinic",
    description: "Bring a question about your prototype.",
    startsAt: new Date(Date.now() + 3600000).toISOString(),
    endsAt: new Date(Date.now() + 7200000).toISOString(),
    location: "Online",
    url: "https://example.com/meeting",
    capacity: 1,
    cancelled: false,
  });
  await command(admin, {
    type: "survey.save",
    eventId: event.id,
    version: 0,
    title: "Rehearsal feedback",
    closesAt: new Date(Date.now() + 86400000).toISOString(),
    published: true,
    questions: [
      {
        id: "useful",
        label: "What helped you?",
        kind: "text",
        required: true,
        options: [],
      },
    ],
  });
  await signIn(participant, "Robin Maker");
  await participant.goto(`/events/${event.id}/register`);
  await participant.getByRole("checkbox", { name: /I accept/ }).check();
  await participant
    .getByRole("button", { name: "Confirm registration" })
    .click();
  await expect(participant.getByRole("status")).toContainText("confirmed");
  await participant.goto(`/events/${event.id}/ideas`);
  await participant
    .getByLabel("Idea title", { exact: false })
    .fill("Shared workshop");
  await participant
    .getByLabel("Opportunity and possible approach")
    .fill("Help neighbors share tools and learn practical repair skills.");
  await participant
    .getByRole("button", { name: "Share idea with the event" })
    .click();
  await expect(participant.getByRole("status")).toContainText("Idea shared");
  await participant.getByRole("button", { name: "Open conversation" }).click();
  await participant.getByRole("button", { name: "Bookmark privately" }).click();
  await expect(participant.getByRole("status")).toContainText("saved");
  await participant
    .getByLabel("Your comment")
    .fill("This can help people repair instead of replace.");
  await participant.getByRole("button", { name: "Post comment" }).click();
  await expect(participant.getByRole("status")).toContainText("Comment posted");
  await participant
    .getByRole("button", { name: "Start a project from this idea" })
    .click();
  await expect(participant).toHaveURL(/\/projects\/[a-f0-9-]+$/);
  await expect(
    participant.getByRole("heading", { name: "Shared workshop", exact: true }),
  ).toBeVisible();
  await participant.goto(`/events/${event.id}/schedule`);
  await participant.getByRole("button", { name: "Reserve a place" }).click();
  await expect(participant.getByRole("status")).toContainText("RSVP confirmed");
  expect(
    (await state(participant)).rsvps.find((r) => r.sessionId === session.id)
      ?.status,
  ).toBe("confirmed");
  await participant.goto(`/events/${event.id}/surveys`);
  await participant
    .getByLabel("What helped you?")
    .fill("The prototype clinic and the clear submission receipt.");
  await participant
    .getByRole("button", { name: "Submit identified response" })
    .click();
  await expect(
    participant.getByText("Your response has been submitted.", { exact: true }),
  ).toBeVisible();
  const calendar = await participant.request.get(
    `/api/events/${event.id}/calendar`,
  );
  expect(calendar.status()).toBe(200);
  expect(await calendar.text()).toContain("BEGIN:VCALENDAR");
  await adminContext.close();
  await participantContext.close();
});
test("responsive public interface, keyboard navigation and event setup UI", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Hackathons with receipts." }),
  ).toBeVisible();
  await expect(
    page.getByText("Loading your innovation workspace..."),
  ).not.toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("desktop-home.png"),
    fullPage: true,
  });
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.keyboard.press("Escape");
  await page
    .getByRole("heading", { name: "Hackathons with receipts." })
    .click();
  await page.screenshot({
    path: testInfo.outputPath("mobile-home.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Sign in", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Menu", exact: true }),
  ).toHaveAttribute("aria-controls", "main-navigation");
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "Menu", exact: true }),
  ).toBeFocused();
  await expect(
    page.getByRole("navigation", { name: "Main", exact: true }),
  ).not.toBeVisible();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("button", { name: "Menu", exact: true }),
  ).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 1280, height: 900 });
  await signIn(page, "Alex Organizer");
  await page.goto("/events/new");
  await page.getByRole("link", { name: "Judging rubric", exact: true }).click();
  await expect(page.locator("#event-rubric")).toBeInViewport();
  await page
    .getByLabel("Event title", { exact: false })
    .fill("UI-created practice event");
  await page
    .getByLabel("Short description")
    .fill("Created through the organizer interface.");
  await page
    .getByLabel("Organizer support contact")
    .fill("Synthetic organizer");
  await page.getByRole("button", { name: "Create event draft" }).click();
  await expect(
    page.getByRole("heading", { name: "Run your event" }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("organizer-workspace.png"),
    fullPage: true,
  });
});

test("redesigned role surfaces keep content and navigation usable at narrow widths", async ({
  page,
}) => {
  test.setTimeout(180000);
  await signIn(page, "Alex Organizer");
  const routes = [
    "/dashboard",
    "/profile",
    "/notifications",
    "/admin",
    "/events/new",
    "/events/demo-event",
    "/events/demo-event/projects",
    "/events/demo-event/ideas",
    "/events/demo-event/people",
    "/events/demo-event/schedule",
    "/events/demo-event/surveys",
    "/events/demo-event/results",
    "/events/demo-event/manage",
    "/events/demo-event/judging",
    "/events/demo-event/register",
    "/events/demo-event/projects/new",
  ];
  for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(route);
      await expect(
        page.getByRole("main").getByRole("heading", { level: 1 }),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `${route} overflows at ${width}px`,
      ).toBeTruthy();
      const anchors = await page
        .locator(".section-links a")
        .evaluateAll((links) =>
          links.map((link) => ({
            href: link.getAttribute("href"),
            exists: !!document.querySelector(link.getAttribute("href") ?? ""),
          })),
        );
      expect(
        anchors.every((anchor) => anchor.exists),
        `Broken page anchor on ${route}`,
      ).toBeTruthy();
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page.evaluate(
      () => getComputedStyle(document.documentElement).scrollBehavior,
    ),
  ).toBe("auto");
});

// Runs the operator CLI against the running server's own store.
function demoData(action: "add" | "remove") {
  const backend = process.env.E2E_POSTGRES_URL ? "postgres" : "sqlite";
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "test-data/cli.ts", action, `--target=${backend}`],
    {
      env: {
        ...process.env,
        NODE_ENV: "test",
        STATE_STORE: backend,
        POSTGRES_URL: process.env.E2E_POSTGRES_URL ?? "",
        AZURE_STORAGE_BLOB_ENDPOINT: "",
        DATA_FILE: join(tmpdir(), `oi-e2e-${process.env.OI_E2E_RUN}.sqlite`),
      },
      encoding: "utf8",
      timeout: 60000,
    },
  );
  expect(result.status, result.stderr).toBe(0);
}
test("guided tour is read-only, sealed against real accounts and disappears with the demo data", async ({
  page,
  context,
}, testInfo) => {
  // The app initializes its store first, as it would in any deployment.
  expect((await state(page)).demo).toBeNull();
  demoData("add");
  try {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: "One event, every role",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "One public page per event",
      }),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Judging", exact: true }).click();
    await expect(
      page.getByRole("tab", { name: "Judging", exact: true }),
    ).toHaveAttribute("aria-selected", "true");
    await expect(
      page.getByRole("heading", {
        name: "Judges score the frozen version, independently",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", {
        name: "One public page per event",
      }),
    ).toBeHidden();
    await expect(
      page.getByRole("heading", { name: "Read the code. Run your own." }),
    ).toBeVisible();
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `Feature gallery overflows at ${width}px`,
      ).toBeTruthy();
    }
    await page
      .getByRole("link", { name: "Try each role in the read-only demo" })
      .click();
    await expect(page).toHaveURL(/\/tour$/);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page
      .getByRole("link", { name: "Take the tour", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Menu", exact: true }),
    ).toHaveAttribute("aria-expanded", "false");
    await page
      .getByRole("button", { name: "View as Mira Vale, participant" })
      .click();
    const bar = page.getByRole("region", { name: "Guided tour" });
    await expect(bar).toContainText("Viewing as Mira Vale");
    await expect(bar).toContainText("Stop 1 of 4");
    await expect(page).toHaveURL(/\/dashboard$/);
    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `Tour navigation overflows at ${width}px`,
      ).toBeTruthy();
      await expect(bar.getByText("Read-only demonstration")).toBeVisible();
      await expect(
        bar.getByRole("link", { name: "A participant's workspace" }),
      ).toBeVisible();
      await page.screenshot({
        path: testInfo.outputPath(`tour-${width}.png`),
      });
    }
    await bar.getByRole("button", { name: "Next stop" }).click();
    await expect(bar).toContainText("Stop 2 of 4");
    await expect(page).toHaveURL(
      /\/events\/oi-fixture-event-repair-bench\/projects\//,
    );
    await expect(
      page.getByRole("heading", { name: "Bench Ticket" }).first(),
    ).toBeVisible();

    const tour = await state(page);
    expect(tour.user?.id).toBe("oi-fixture-person-mira");
    expect(tour.demo?.persona?.steps).toHaveLength(4);
    const write = await page.request.post("/api/platform", {
      headers: { Origin: origin },
      data: {
        key: randomUUID(),
        command: {
          type: "profile.save",
          name: "Changed by a visitor",
          skills: "",
          interests: "",
          bio: "",
          directory: false,
        },
      },
    });
    expect(write.status()).toBe(403);
    expect((await write.json()).error).toContain("read-only");

    await bar.getByRole("button", { name: "Exit tour" }).click();
    await expect(page).toHaveURL(`${origin}/`);
    await expect(bar).toHaveCount(0);
    expect((await state(page)).user).toBeNull();

    await signIn(page, "Robin Maker");
    const open = (await state(page)).events.find(
      (e) => e.id === "oi-fixture-event-repair-bench",
    );
    expect(open?.title).toMatch(/^Demo: /);
    await page.goto("/events/oi-fixture-event-repair-bench");
    await expect(
      page.getByRole("link", { name: "See it from the inside", exact: true }),
    ).toBeVisible();
    const sealed = await page.request.post("/api/platform", {
      headers: { Origin: origin },
      data: {
        key: randomUUID(),
        command: {
          type: "registration.save",
          eventId: "oi-fixture-event-repair-bench",
          version: 0,
          modes: ["participant"],
          invitations: true,
          venue: "Online",
          answers: {},
          confirm: true,
          consent: true,
          policyVersion: open?.version,
        },
      },
    });
    expect(sealed.status()).toBe(403);
    expect((await sealed.json()).error).toContain("Demo events are read-only");

    await context.clearCookies();
    const started = await page.request.post("/api/auth/demo", {
      headers: { Origin: origin },
      data: { userId: "oi-fixture-person-judge" },
    });
    expect(started.ok()).toBeTruthy();
    expect((await state(page)).user?.id).toBe("oi-fixture-person-judge");
    const admin = await page.request.post("/api/auth/demo", {
      headers: { Origin: origin },
      data: { userId: "local-admin" },
    });
    expect(admin.status()).toBe(404);
  } finally {
    demoData("remove");
  }
  const after = await state(page);
  expect(after.user).toBeNull();
  expect(after.demo).toBeNull();
  await page.goto("/tour");
  await expect(
    page.getByRole("heading", { name: "The guided tour is not available" }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Take the tour" })).toHaveCount(
    0,
  );
});
