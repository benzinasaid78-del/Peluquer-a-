import "./globals.css";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
export const metadata = { title: "CitaPro — Reservas para tu salón", description: "Reservas y fidelidad para barberías, peluquerías y centros de estética." };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="es" className={inter.variable}><body className="min-h-screen bg-canvas text-ink">{children}</body></html>;
}
