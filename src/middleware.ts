import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/admin/login" || path === "/api/admin/auth") return NextResponse.next();
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = request.cookies.get("admin_session")?.value;
  if (secret && token) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret), { issuer: "ashus-bakery-admin" });
      return NextResponse.next();
    } catch {
      // Invalid or expired sessions continue to the redirect below.
    }
  }
  if (path.startsWith("/api/")) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const login = new URL("/admin/login", request.url);
  login.searchParams.set("next", path);
  return NextResponse.redirect(login);
}

export const config = { matcher: ["/admin/:path*", "/api/admin/:path*"] };
