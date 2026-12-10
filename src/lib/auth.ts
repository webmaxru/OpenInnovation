import { createHash } from "node:crypto";
import { errors, jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import * as oidc from "openid-client";
import { activeUser, ensure } from "./domain";
import type { State, User } from "./model";
import { store } from "./store";

const cookieName = "oi-session";
export const flowCookie = "oi-login";
export function devAuthEnabled() {
  return process.env.NODE_ENV !== "production" && process.env.DEV_AUTH === "1";
}
function signingKey() {
  const secret = process.env.SESSION_SECRET ?? "";
  ensure(
    secret.length >= 43,
    "Configure SESSION_SECRET with at least 32 random bytes.",
    503,
  );
  return new TextEncoder().encode(secret);
}
export function appOrigin() {
  const value =
    process.env.APP_ORIGIN ??
    (process.env.NODE_ENV !== "production" ? "http://localhost:3000" : "");
  ensure(value, "Configure APP_ORIGIN before enabling authentication.", 503);
  const parsed = new URL(value);
  ensure(
    parsed.origin === value &&
      (parsed.protocol === "https:" ||
        (process.env.NODE_ENV !== "production" &&
          ["localhost", "127.0.0.1"].includes(parsed.hostname))),
    "APP_ORIGIN must be the canonical HTTPS origin.",
    503,
  );
  return value;
}
export function checkOrigin(request: Request) {
  ensure(
    request.headers.get("origin") === appOrigin(),
    "This request did not originate from the application.",
    403,
  );
  ensure(
    request.headers.get("sec-fetch-site") !== "cross-site",
    "Cross-site requests are not allowed.",
    403,
  );
}
export async function signToken(
  data: Record<string, unknown>,
  audience: string,
  duration: string,
) {
  return new SignJWT(data)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer("openinnovation")
    .setAudience(audience)
    .setExpirationTime(duration)
    .sign(signingKey());
}
export async function verifyToken(token: string, audience: string) {
  return (
    await jwtVerify(token, signingKey(), {
      algorithms: ["HS256"],
      issuer: "openinnovation",
      audience,
    })
  ).payload;
}
export async function sessionUser(state: State): Promise<User | null> {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token) return null;
  try {
    const data = await verifyToken(token, "session");
    if (typeof data.sub !== "string") return null;
    const user = state.users.find(
      (u) => u.id === data.sub && u.active && u.sessionVersion === data.version,
    );
    return user ?? null;
  } catch (error) {
    if (error instanceof errors.JOSEError) return null;
    throw error;
  }
}
export const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
});
export async function establishSession(user: User, hours = 8) {
  (await cookies()).set(
    cookieName,
    await signToken(
      { sub: user.id, version: user.sessionVersion },
      "session",
      `${hours}h`,
    ),
    { ...cookieOptions(), maxAge: hours * 3600 },
  );
}
export async function endSession() {
  (await cookies()).delete(cookieName);
}
let configuration: Promise<oidc.Configuration> | undefined;
export function oidcConfiguration() {
  if (!configuration) {
    const tenant = process.env.OIDC_TENANT_ID;
    const client = process.env.OIDC_CLIENT_ID;
    const secret = process.env.OIDC_CLIENT_SECRET;
    ensure(
      tenant && /^[0-9a-f-]{36}$/i.test(tenant) && client && secret,
      "Managed sign-in is not configured. Contact the platform operator.",
      503,
    );
    configuration = oidc.discovery(
      new URL(`https://login.microsoftonline.com/${tenant}/v2.0`),
      client,
      secret,
    );
    configuration.catch(() => {
      configuration = undefined;
    });
  }
  return configuration;
}
export async function beginLogin() {
  const config = await oidcConfiguration();
  const verifier = oidc.randomPKCECodeVerifier();
  const state = oidc.randomState();
  const nonce = oidc.randomNonce();
  const cookie = await signToken({ verifier, state, nonce }, "login", "10m");
  (await cookies()).set(flowCookie, cookie, {
    ...cookieOptions(),
    maxAge: 600,
  });
  return oidc.buildAuthorizationUrl(config, {
    redirect_uri: `${appOrigin()}/api/auth/callback`,
    scope: "openid profile",
    code_challenge: await oidc.calculatePKCECodeChallenge(verifier),
    code_challenge_method: "S256",
    state,
    nonce,
  });
}
export async function completeLogin(request: Request) {
  const jar = await cookies();
  const raw = jar.get(flowCookie)?.value;
  jar.delete(flowCookie);
  ensure(raw, "Sign-in expired. Start again from the sign-in page.", 401);
  const flow = await verifyToken(raw, "login").catch((error: unknown) => {
    if (!(error instanceof errors.JOSEError)) throw error;
    ensure(false, "Sign-in expired. Start again from the sign-in page.", 401);
  });
  ensure(
    typeof flow.verifier === "string" &&
      typeof flow.state === "string" &&
      typeof flow.nonce === "string",
    "Invalid sign-in transaction.",
    401,
  );
  const actual = new URL(request.url);
  const callback = new URL(`${appOrigin()}/api/auth/callback`);
  callback.search = actual.search;
  const tokens = await oidc.authorizationCodeGrant(
    await oidcConfiguration(),
    callback,
    {
      pkceCodeVerifier: flow.verifier,
      expectedState: flow.state,
      expectedNonce: flow.nonce,
      idTokenExpected: true,
    },
  );
  const claims = tokens.claims();
  ensure(
    claims?.sub && claims.iss && claims.tid === process.env.OIDC_TENANT_ID,
    "The identity provider returned an unexpected account.",
    401,
  );
  const userId = createHash("sha256")
    .update(`${claims.iss}\0${claims.sub}`)
    .digest("hex");
  const user = await store().transact((state) => {
    const prior = state.users.find((u) => u.id === userId);
    if (prior) return activeUser(state, prior.id);
    const next: User = {
      id: userId,
      name:
        typeof claims.name === "string"
          ? claims.name.slice(0, 120)
          : "Participant",
      skills: "",
      interests: "",
      bio: "",
      directory: false,
      active: true,
      sessionVersion: 1,
      admin:
        claims.oid === process.env.BOOTSTRAP_ADMIN_OBJECT_ID &&
        !!process.env.BOOTSTRAP_ADMIN_OBJECT_ID,
    };
    state.users.push(next);
    return next;
  });
  await establishSession(user);
}
