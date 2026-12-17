import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * Try to refresh the access token.
 */
const tryRefreshToken = async (
  refreshTokenCookie: string
): Promise<string[] | null> => {
  try {
    const response = await fetch(`${API_URL}/auth/refresh`, {
      body: JSON.stringify({}),
      headers: {
        "Content-Type": "application/json",
        Cookie: refreshTokenCookie,
      },
      method: "POST",
    });

    if (!response.ok) {
      return null;
    }
    return response.headers.getSetCookie();
  } catch {
    return null;
  }
};

/**
 * Decode JWT payload without verification (just to check expiry).
 * Handles tokens that may be wrapped in an outer base64 encoding.
 */
const unwrapToken = (token: string): string => {
  const parts = token.split(".");
  if (parts.length === 3) {
    return token;
  }
  try {
    const decoded = Buffer.from(parts[0], "base64url").toString();
    return decoded.includes(".") ? decoded : token;
  } catch {
    return token;
  }
};

const decodeJwtPayload = (token: string): unknown => {
  try {
    const jwtToken = unwrapToken(token);
    const jwtParts = jwtToken.split(".");
    if (jwtParts.length !== 3) {
      return null;
    }

    const [, payloadBase64] = jwtParts;
    return JSON.parse(Buffer.from(payloadBase64, "base64url").toString());
  } catch {
    return null;
  }
};

/**
 * Check if token is expired or about to expire (within 30 seconds).
 */
const isTokenExpired = (token: string): boolean => {
  const payload = decodeJwtPayload(token) as Record<string, unknown> | null;
  if (!payload?.exp || typeof payload.exp !== "number") {
    return true;
  }

  const now = Math.floor(Date.now() / 1000);
  return payload.exp <= now + 30;
};

/**
 * Extract cookie name=value pairs from Set-Cookie headers.
 */
const extractCookieValues = (setCookies: string[]): string =>
  setCookies.map((cookie) => cookie.split(";")[0]).join("; ");

const buildRefreshedResponse = (
  request: NextRequest,
  setCookies: string[]
): NextResponse => {
  const existingCookies = request.headers.get("cookie") ?? "";
  const newCookieValues = extractCookieValues(setCookies);
  const mergedCookies = existingCookies
    ? `${existingCookies}; ${newCookieValues}`
    : newCookieValues;

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("cookie", mergedCookies);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  for (const cookie of setCookies) {
    response.headers.append("Set-Cookie", cookie);
  }
  return response;
};

export const middleware = async (request: NextRequest) => {
  const accessToken = request.cookies.get("access_token")?.value;
  const refreshToken = request.cookies.get("refresh_token")?.value;

  if (!refreshToken || isTokenExpired(refreshToken)) {
    return NextResponse.next();
  }

  if (accessToken && !isTokenExpired(accessToken)) {
    return NextResponse.next();
  }

  const setCookies = await tryRefreshToken(`refresh_token=${refreshToken}`);

  if (setCookies && setCookies.length > 0) {
    return buildRefreshedResponse(request, setCookies);
  }

  return NextResponse.next();
};

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sign-in|sign-up|.*\\.).*)",
  ],
};
