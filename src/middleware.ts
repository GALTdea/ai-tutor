import { NextRequest, NextResponse } from "next/server";
import {
  isHouseholdGateEnabled,
  isRequestHouseholdAuthorized,
  sanitizeNextPath,
} from "@/lib/security/householdAuth";

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (
    pathname === "/unlock" ||
    pathname.startsWith("/api/auth/unlock")
  ) {
    return NextResponse.next();
  }

  if (!isHouseholdGateEnabled()) {
    return NextResponse.next();
  }

  const authorized = await isRequestHouseholdAuthorized(req);
  if (authorized) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    return NextResponse.json(
      {
        error: "Household passcode required.",
        code: "HOUSEHOLD_LOCKED",
      },
      { status: 401 }
    );
  }

  const unlockUrl = req.nextUrl.clone();
  unlockUrl.pathname = "/unlock";
  const nextTarget = sanitizeNextPath(`${pathname}${search}`);
  unlockUrl.search =
    nextTarget !== "/" ? `?next=${encodeURIComponent(nextTarget)}` : "";
  return NextResponse.redirect(unlockUrl);
}

/**
 * Exclude Next.js internals and `/content/` static assets (catalog JSON, modules,
 * PDFs, and Phase 11C media bundles) so static files are served directly with native
 * HTTP Range (`206 Partial Content`) support for iPad Safari `<video>` seeking.
 */
export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|content/).*)"],
};
