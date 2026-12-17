import { connection, NextResponse } from "next/server";
import { adminPasswordConfigured, isAdmin } from "@/lib/admin/session";

const noStore = { "Cache-Control": "no-store" };

export function adminJson(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: noStore });
}

export async function adminDenied() {
  await connection();
  if (!adminPasswordConfigured()) {
    return adminJson({ error: "La caja no está configurada. Define ADMIN_PASSWORD en el servidor." }, 503);
  }
  if (!(await isAdmin())) {
    return adminJson({ error: "Inicia sesión de administrador." }, 401);
  }
  return null;
}
