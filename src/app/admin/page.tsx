import { AdminHome } from "@/components/admin/admin-home";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "Administración",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <AdminHome />;
}
