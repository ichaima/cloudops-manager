import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "./lib/jwt";

export async function proxy(request: NextRequest) {
  const session = await verifyToken(request.cookies.get("cloudops_session")?.value);
  if (!session) return NextResponse.redirect(new URL("/login", request.url));
  if (request.nextUrl.pathname.startsWith("/users") && session.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/projects/:path*", "/servers/:path*", "/applications/:path*", "/alerts/:path*", "/teams/:path*", "/users/:path*", "/profile/:path*"],
};
