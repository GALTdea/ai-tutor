import { NextRequest, NextResponse } from "next/server";
import {
  getConfiguredHouseholdPasscode,
  HOUSEHOLD_COOKIE_NAME,
  HOUSEHOLD_SESSION_TTL_SECONDS,
  isHouseholdGateEnabled,
  isRequestHouseholdAuthorized,
  signHouseholdToken,
  verifyPasscodeMatch,
} from "@/lib/security/householdAuth";
import { checkRateLimit, getClientIp } from "@/lib/security/rateLimit";

const UNLOCK_MAX_ATTEMPTS = 10;
const UNLOCK_WINDOW_MS = 15 * 60 * 1000;

export async function GET(req: NextRequest) {
  const enabled = isHouseholdGateEnabled();
  const authorized = await isRequestHouseholdAuthorized(req);
  return NextResponse.json({ enabled, authorized });
}

export async function POST(req: NextRequest) {
  const expectedPasscode = getConfiguredHouseholdPasscode();
  if (!expectedPasscode) {
    return NextResponse.json({ ok: true, bypassed: true });
  }

  const ip = getClientIp(req);
  const limit = checkRateLimit(
    `unlock:${ip}`,
    UNLOCK_MAX_ATTEMPTS,
    UNLOCK_WINDOW_MS
  );
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many passcode attempts. Please wait a few minutes and try again.",
        retryAfterSec: limit.retryAfterSec,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  let candidate = "";
  try {
    const body = (await req.json()) as { passcode?: unknown };
    candidate = typeof body?.passcode === "string" ? body.passcode : "";
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  if (!verifyPasscodeMatch(candidate, expectedPasscode)) {
    return NextResponse.json(
      { error: "Incorrect household passcode." },
      { status: 401 }
    );
  }

  const token = await signHouseholdToken(expectedPasscode);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(HOUSEHOLD_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: HOUSEHOLD_SESSION_TTL_SECONDS,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(HOUSEHOLD_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
