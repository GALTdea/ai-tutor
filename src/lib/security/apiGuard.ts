import { NextRequest, NextResponse } from "next/server";
import { isRequestHouseholdAuthorized } from "./householdAuth";
import { checkRateLimit, getRateLimitClientKey } from "./rateLimit";

export async function guardProtectedApiRequest(
  req: NextRequest,
  options: {
    scope: string;
    maxRequests: number;
    windowMs: number;
  }
): Promise<NextResponse | null> {
  const authorized = await isRequestHouseholdAuthorized(req);
  if (!authorized) {
    return NextResponse.json(
      {
        error: "Household passcode required.",
        code: "HOUSEHOLD_LOCKED",
      },
      { status: 401 }
    );
  }

  const key = getRateLimitClientKey(req, options.scope);
  const limit = checkRateLimit(key, options.maxRequests, options.windowMs);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many requests — please wait a few seconds and try again.",
        code: "RATE_LIMITED",
        retryAfterSec: limit.retryAfterSec,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limit.retryAfterSec) },
      }
    );
  }

  return null;
}
