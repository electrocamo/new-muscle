import { connection } from "next/server";
import { adminJson } from "@/lib/admin/guard";
import { adminPasswordConfigured, isAdmin } from "@/lib/admin/session";

export async function GET() {
  await connection();
  const configured = adminPasswordConfigured();
  const authenticated = configured ? await isAdmin() : false;
  return adminJson({ authenticated, configured });
}
