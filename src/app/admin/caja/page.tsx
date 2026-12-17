import { CajaDesk } from "@/components/admin/caja-desk";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "Caja",
  robots: { index: false, follow: false },
};

export default function CajaPage() {
  return <CajaDesk />;
}
