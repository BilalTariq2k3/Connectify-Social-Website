import { NextResponse } from "next/server";
import { verifyAuthToken } from "./lib/jwt";

const publicRoutes = ["/connectify/login", "/connectify/signin"];

export default async function proxy(req) {
  const path = req.nextUrl.pathname;
  const isPublicRoute = publicRoutes.includes(path);

  const token = req.cookies.get("token")?.value;
  const session = token ? await verifyAuthToken(token) : null;

  if (!isPublicRoute && !session?.userId) {
    return NextResponse.redirect(new URL("/connectify/login", req.nextUrl));
  }

  if (isPublicRoute && session?.userId) {
    return NextResponse.redirect(new URL("/connectify/dashboard", req.nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.png$).*)"],
};
