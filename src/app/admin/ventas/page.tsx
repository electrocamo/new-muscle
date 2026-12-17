import { VentasBoard } from "@/components/admin/ventas-board";
import type { Metadata } from "next";

export const instant = false;

export const metadata: Metadata = {
  title: "Ventas",
  robots: { index: false, follow: false },
};

export default function VentasPage() {
  return <VentasBoard />;
}
