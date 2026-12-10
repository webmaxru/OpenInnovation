// Captures the landing page's feature screenshots from the demonstration
// package, so the images always show the product as built. Starts its own dev
// server on a throwaway SQLite store, installs the demo with the operator CLI,
// views each screen as a tour persona and writes WebP files to
// src/assets/screens. Run with: npm run screenshots
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(root, "src", "assets", "screens");
const port = Number(process.env.SCREENSHOT_PORT ?? 3300);
const origin = `http://localhost:${port}`;
const run = `${process.pid}-${Date.now()}`;
const dataFile = join(tmpdir(), `oi-screens-${run}.sqlite`);
const mediaDir = join(tmpdir(), `oi-screens-media-${run}`);
const env = {
  ...process.env,
  STATE_STORE: "sqlite",
  POSTGRES_URL: "",
  AZURE_STORAGE_BLOB_ENDPOINT: "",
  DEV_AUTH: "",
  APP_ORIGIN: origin,
  SESSION_SECRET: randomBytes(48).toString("base64url"),
  DATA_FILE: dataFile,
  MEDIA_DIR: mediaDir,
  NEXT_TELEMETRY_DISABLED: "1",
};

const event = (slug) => `/events/oi-fixture-event-${slug}`;
// Only the signed-in persona sees its own tour steps, so links resolve after login.
const projectOf = (slug) => (persona) =>
  persona?.steps
    .map((s) => s.href)
    .find((href) => href.startsWith(`${event(slug)}/projects/`));
// Persona keys match test-data/fixtures.ts; null views the page signed out.
const shots = [
  { file: "event", persona: null, path: event("night-stop") },
  { file: "workspace", persona: "mira", path: "/dashboard" },
  { file: "team", persona: "mira", path: projectOf("repair-bench") },
  {
    file: "submission",
    persona: "mira",
    path: projectOf("market-crates"),
    focus: ".submission-panel",
  },
  {
    file: "judging",
    persona: "judge",
    path: `${event("market-crates")}/judging`,
    click: ".assignment-row",
  },
  { file: "results", persona: null, path: `${event("market-crates")}/results` },
  {
    file: "operations",
    persona: "chair",
    path: `${event("quiet-route")}/manage`,
  },
];
// Tour chrome and the dev-mode indicator are not part of the product screen.
const hide = `
  .tour-bar, nextjs-portal { display: none !important; }
  html { scroll-behavior: auto !important; }
  *, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }
`;

function startServer() {
  const server = spawn(
    process.execPath,
    [
      join(root, "node_modules", "next", "dist", "bin", "next"),
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: root,
      env,
      stdio: ["ignore", "pipe", "pipe"],
      detached: process.platform !== "win32",
    },
  );
  let log = "";
  server.stdout.on("data", (chunk) => {
    log += chunk;
  });
  server.stderr.on("data", (chunk) => {
    log += chunk;
  });
  return { server, log: () => log };
}

function stopServer(server) {
  if (server.exitCode !== null) return;
  if (process.platform === "win32")
    spawnSync("taskkill", ["/pid", String(server.pid), "/t", "/f"], {
      stdio: "ignore",
    });
  else process.kill(-server.pid, "SIGTERM");
}

async function waitForHealth(server, log) {
  const deadline = Date.now() + 180000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null)
      throw new Error(`The dev server exited early.\n${log()}`);
    try {
      if ((await fetch(`${origin}/api/health`)).ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`The dev server did not become healthy.\n${log()}`);
}

function installDemo() {
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "test-data/cli.ts", "add", "--target=sqlite"],
    { cwd: root, env: { ...env, NODE_ENV: "test" }, encoding: "utf8" },
  );
  if (result.status !== 0)
    throw new Error(`Installing the demo failed.\n${result.stderr}`);
  process.stdout.write(result.stdout);
}

async function capture(page, shot) {
  const context = page.context();
  await context.clearCookies();
  let persona = null;
  if (shot.persona) {
    const response = await page.request.post(`${origin}/api/auth/demo`, {
      headers: { Origin: origin },
      data: { userId: `oi-fixture-person-${shot.persona}` },
    });
    if (!response.ok())
      throw new Error(
        `Could not view as ${shot.persona}: ${await response.text()}`,
      );
    const view = await (
      await page.request.get(`${origin}/api/platform`)
    ).json();
    persona = view.demo?.persona ?? null;
  }
  const path = typeof shot.path === "function" ? shot.path(persona) : shot.path;
  if (!path) throw new Error(`No demo page found for ${shot.file}.`);
  await page.goto(`${origin}${path}`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: hide });
  await page.locator("main h1").first().waitFor();
  await page.locator(".loading").waitFor({ state: "detached" });
  await page.evaluate(() => document.fonts.ready);
  if (shot.click) await page.locator(shot.click).first().click();
  if (shot.focus) {
    await page
      .locator(shot.focus)
      .first()
      .evaluate((element) =>
        window.scrollTo(0, element.getBoundingClientRect().top + scrollY - 96),
      );
  }
  const png = await page.screenshot({ type: "png" });
  const file = join(output, `${shot.file}.webp`);
  await sharp(png)
    .resize({ width: 1600 })
    .webp({ quality: 82, effort: 6 })
    .toFile(file);
  const { size } = await stat(file);
  console.log(
    `${shot.file}.webp  ${path}  ${(size / 1024).toFixed(0)} KB${shot.persona ? `  as ${shot.persona}` : ""}`,
  );
}

async function main() {
  await mkdir(output, { recursive: true });
  const { server, log } = startServer();
  let browser;
  try {
    await waitForHealth(server, log);
    // The app initializes its store first, as it would in any deployment.
    const initial = await fetch(`${origin}/api/platform`);
    if (!initial.ok) throw new Error("The store did not initialize.");
    installDemo();
    const { demo } = await (await fetch(`${origin}/api/platform`)).json();
    if (!demo?.personas?.length)
      throw new Error("The demonstration package is not visible.");
    browser = await chromium.launch();
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    for (const shot of shots) await capture(page, shot);
  } catch (error) {
    console.error(log().split("\n").slice(-40).join("\n"));
    throw error;
  } finally {
    await browser?.close();
    stopServer(server);
    // The killed server can hold the database briefly on Windows.
    const gone = {
      force: true,
      recursive: true,
      maxRetries: 10,
      retryDelay: 300,
    };
    for (const suffix of ["", "-wal", "-shm"])
      await rm(`${dataFile}${suffix}`, gone).catch(() => undefined);
    await rm(mediaDir, gone).catch(() => undefined);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
