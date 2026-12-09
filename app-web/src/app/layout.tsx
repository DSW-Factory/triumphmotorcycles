import type { Metadata, Viewport } from "next";
import { campaign } from "@/content/campaign";
import "./globals.css";

export const metadata: Metadata = {
  title: campaign.meta.title,
  description: campaign.meta.description,
  robots: { index: false, follow: false },
  // Sin favicon oficial disponible: evita que el navegador pida /favicon.ico fuera de /landing.
  icons: { icon: "data:," },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
