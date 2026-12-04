import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Triumph Argentina | Consultá tu próxima Triumph",
  description:
    "Elegí el modelo y el concesionario para recibir asesoramiento. Landing de campaña Triumph Argentina.",
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  );
}
