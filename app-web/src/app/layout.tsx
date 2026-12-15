import type { Metadata, Viewport } from "next";
import { deployment } from "@/config/deployment";
import { withBasePath } from "@/config/site";
import { campaign } from "@/content/campaign";
import "./globals.css";

/** Definir `NEXT_PUBLIC_CANONICAL_URL` en producción (p. ej. https://www.triumphmotorcycles.com.ar/contacto). */
const canonical = deployment.canonicalUrl !== "" ? deployment.canonicalUrl : undefined;

export const metadata: Metadata = {
  title: campaign.meta.title,
  description: campaign.meta.description,
  robots: { index: false, follow: false },
  ...(canonical
    ? {
        alternates: {
          canonical,
        },
      }
    : {}),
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