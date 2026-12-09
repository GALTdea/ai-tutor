import type { NextRequest } from "next/server";

export const HOUSEHOLD_COOKIE_NAME = "wondermath_household_session";
export const HOUSEHOLD_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(b64url: string): Uint8Array | null {
  if (!b64url || !/^[A-Za-z0-9_-]+$/.test(b64url)) {
    return null;
  }
  const padded = b64url.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (b64url.length % 4)) % 4);
  try {
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function constantTimeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i += 1) {
    const byteA = i < a.length ? a[i] : 0;
    const byteB = i < b.length ? b[i] : 0;
    diff |= byteA ^ byteB;
  }
  return diff === 0;
}

export function getConfiguredHouseholdPasscode(): string | null {
  const raw = process.env.HOUSEHOLD_PASSCODE;
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  return trimmed.length > 0 ? trimmed : null;
}

export function isHouseholdGateEnabled(): boolean {
  return getConfiguredHouseholdPasscode() !== null;
}

export function verifyPasscodeMatch(candidate: string, expected: string): boolean {
  const a = encoder.encode(candidate.trim());
  const b = encoder.encode(expected.trim());
  if (a.length === 0 || b.length === 0) return false;
  return constantTimeEqualBytes(a, b);
}

async function importHmacKey(passcode: string): Promise<CryptoKey> {
  const extraSecret = process.env.HOUSEHOLD_COOKIE_SECRET?.trim() || "";
  const material = encoder.encode(
    `wondermath-household-v1:${passcode}:${extraSecret}`
  );
  return await globalThis.crypto.subtle.importKey(
    "raw",
    material,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signHouseholdToken(
  passcode: string,
  ttlSeconds = HOUSEHOLD_SESSION_TTL_SECONDS
): Promise<string> {
  const expiresAtMs = Date.now() + ttlSeconds * 1000;
  const nonceBytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(nonceBytes);
  const nonce = toBase64Url(nonceBytes);
  const payload = `v1.${expiresAtMs}.${nonce}`;
  const key = await importHmacKey(passcode);
  const sigBuf = await globalThis.crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payload)
  );
  const sig = toBase64Url(new Uint8Array(sigBuf));
  return `${payload}.${sig}`;
}

export async function verifyHouseholdToken(
  token: string | undefined | null,
  passcode: string
): Promise<boolean> {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 4) return false;
  const [version, expiresRaw, nonce, sigRaw] = parts;
  if (version !== "v1" || !nonce || !sigRaw) return false;

  const expiresAtMs = Number(expiresRaw);
  if (!Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) {
    return false;
  }

  const sigBytes = fromBase64Url(sigRaw);
  if (!sigBytes) return false;

  try {
    const key = await importHmacKey(passcode);
    const payload = `${version}.${expiresRaw}.${nonce}`;
    const expectedBuf = await globalThis.crypto.subtle.sign(
      "HMAC",
      key,
      encoder.encode(payload)
    );
    return constantTimeEqualBytes(sigBytes, new Uint8Array(expectedBuf));
  } catch {
    return false;
  }
}

export async function isRequestHouseholdAuthorized(
  req: NextRequest
): Promise<boolean> {
  const passcode = getConfiguredHouseholdPasscode();
  if (!passcode) return true;
  const token = req.cookies.get(HOUSEHOLD_COOKIE_NAME)?.value;
  return await verifyHouseholdToken(token, passcode);
}

export function sanitizeNextPath(raw: string | null | undefined): string {
  if (!raw || typeof raw !== "string") return "/";
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\n") ||
    trimmed.includes("\r")
  ) {
    return "/";
  }
  return trimmed;
}
