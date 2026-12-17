import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE,
  adminCookieOptions,
  adminPasswordConfigured,
  createSessionToken,
  requestIsSecure,
  verifyPassword,
} from "@/lib/admin/session";

export async function POST(request: Request) {
  if (!adminPasswordConfigured()) {
    return NextResponse.json(
      { error: "La caja no está configurada. Define ADMIN_PASSWORD en el servidor." },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let password = "";
  try {
    const body = (await request.json()) as { password?: unknown };
    if (typeof body.password === "string") password = body.password;
  } catch {
    return NextResponse.json({ error: "JSON inválido." }, { status: 400 });
  }

  if (!verifyPassword(password)) {
    return NextResponse.json({ error: "La clave no coincide." }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }

  const response = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  response.cookies.set(ADMIN_COOKIE, createSessionToken(), adminCookieOptions(requestIsSecure(request)));
  return response;
}
