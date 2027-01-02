import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "Reservas", description: "Sistema de reservas para peluquerías y salones de belleza" };
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="es"><body className="bg-stone-50 text-stone-900 min-h-screen">{children}</body></html>;
}
