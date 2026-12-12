import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE_NAME,
  REFRESH_COOKIE_NAME,
  verifyAccessToken,
  verifyRefreshToken,
} from "@/lib/auth";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isCandidateDash = pathname.startsWith("/dashboard/candidate");
  const isEmployerDash = pathname.startsWith("/dashboard/employer");

  if (!isCandidateDash && !isEmployerDash) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;

  let payload = accessToken ? await verifyAccessToken(accessToken) : null;
  if (!payload && refreshToken) {
    payload = await verifyRefreshToken(refreshToken);
  }

  if (!payload) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isCandidateDash && payload.role !== "CANDIDATE" && payload.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard/employer", request.url));
  }

  if (isEmployerDash && payload.role !== "EMPLOYER" && payload.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard/candidate", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
