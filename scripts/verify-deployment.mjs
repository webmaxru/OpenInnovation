import assert from "node:assert/strict";

const origin = process.argv[2];
assert.ok(
  origin && new URL(origin).origin === origin,
  "Supply a canonical HTTPS origin",
);
assert.equal(new URL(origin).protocol, "https:");
const get = (path, init = {}) =>
  fetch(`${origin}${path}`, {
    signal: AbortSignal.timeout(60000),
    redirect: "manual",
    ...init,
  });

const home = await get("/");
assert.equal(home.status, 200);
assert.match(await home.text(), /Ideas deserve a fair path to impact/);
assert.equal(home.headers.get("x-content-type-options"), "nosniff");
assert.equal(home.headers.get("x-frame-options"), "DENY");
assert.ok(
  !home.headers.get("content-security-policy")?.includes("unsafe-eval"),
);
console.log("PASS homepage and production security headers");

for (const path of ["/api/health", "/api/ready"]) {
  const response = await get(path);
  assert.equal(response.status, 200, path);
  console.log(`PASS ${path}`);
}
const configResponse = await get("/api/auth/config");
assert.equal(configResponse.status, 200);
const config = await configResponse.json();
assert.equal(config.local, false);
assert.deepEqual(config.accounts, []);
const local = await get("/api/auth/local", {
  method: "POST",
  headers: { Origin: origin, "Content-Type": "application/json" },
  body: JSON.stringify({ userId: "local-admin" }),
});
assert.equal(local.status, 404);
console.log("PASS synthetic sign-in disabled");

const platform = await get("/api/platform");
assert.equal(platform.status, 200);
assert.equal((await platform.json()).user, null);
assert.equal(
  (
    await get("/api/platform", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: "{}",
    })
  ).status,
  401,
);
assert.equal(
  (
    await get("/api/platform", {
      method: "POST",
      headers: { Origin: "https://example.com" },
    })
  ).status,
  403,
);
console.log("PASS anonymous view and denied mutations");

const login = await get("/api/auth/login");
assert.ok([302, 303, 307].includes(login.status));
const redirect = new URL(login.headers.get("location"));
assert.equal(redirect.origin, "https://login.microsoftonline.com");
assert.equal(
  redirect.searchParams.get("redirect_uri"),
  `${origin}/api/auth/callback`,
);
assert.equal(redirect.searchParams.get("code_challenge_method"), "S256");
for (const key of ["code_challenge", "nonce", "state"]) {
  assert.ok(redirect.searchParams.get(key)?.length > 10, key);
}
const cookie = login.headers.get("set-cookie") ?? "";
for (const flag of ["HttpOnly", "Secure", "SameSite=lax"]) {
  assert.ok(cookie.toLowerCase().includes(flag.toLowerCase()), flag);
}
console.log("PASS Entra discovery, PKCE redirect and protected login cookie");
console.log("Interactive account sign-in is a separate operator check.");
