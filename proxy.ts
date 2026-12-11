import { jwtVerify } from "jose";
import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE } from "./lib/auth-cookies";

// First line of defence for /admin: no valid admin cookie, no admin pages.
// (Every admin page and Server Action checks the session again, against the database.)
async function hasAdminCookie(req: NextRequest) {
  const token = req.cookies.get(ADMIN_COOKIE)?.value;
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return false;
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"] });
    return payload.role === "admin";
  } catch {
    return false;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // The login page decides for itself (it checks the database), so an old
  // cookie from before a password change can't cause a redirect loop.
  if (pathname === "/admin/login") return NextResponse.next();
  if (await hasAdminCookie(req)) return NextResponse.next();

  const login = new URL("/admin/login", req.url);
  login.searchParams.set("from", pathname + search);
  const res = NextResponse.redirect(login);
  res.cookies.delete(ADMIN_COOKIE);
  return res;
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
