import "./globals.css";
import type { ReactNode } from "react";
import { Lora } from "next/font/google";
const lora = Lora({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-lora", display: "swap" });
export const metadata = { title: "PeluBenzi — Reservas para tu salón", description: "Reservas y fidelidad para barberías, peluquerías y centros de estética." };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="es" className={lora.variable}><body className="min-h-screen bg-canvas font-sans text-ink">{children}</body></html>;
}
