import type { Metadata, Viewport } from "next";
import { withBasePath } from "@/config/site";
import { campaign } from "@/content/campaign";
import "./globals.css";

export const metadata: Metadata = {
  title: campaign.meta.title,
  description: campaign.meta.description,
  robots: { index: false, follow: false },
  icons: {
    icon: [{ url: withBasePath("/brand/triumph-badge-icon.png"), type: "image/png" }],
  },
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