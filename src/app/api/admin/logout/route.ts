import { NextResponse } from "next/server";
import { ADMIN_COOKIE, requestIsSecure } from "@/lib/admin/session";

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(ADMIN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: requestIsSecure(request),
    path: "/",
    maxAge: 0,
  });
  return response;
}
