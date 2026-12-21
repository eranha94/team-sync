import { type NextRequest, NextResponse } from "next/server";

import { readSession, SESSION_COOKIE } from "./lib/tactics/session";

// Only signed-in people get the board, the guide and their files.
// The API checks again that the person was not removed since.
export function proxy(request: NextRequest) {
  if (readSession(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next();
  }
  return /\.(js|css)$/.test(request.nextUrl.pathname)
    ? new NextResponse(null, { status: 401 })
    : NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: ["/", "/guide", "/tactics/:path*"],
};
