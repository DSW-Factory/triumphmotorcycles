import type { Metadata } from "next";
import Link from "next/link";
import { DemoBanner } from "@/components/DemoBanner";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { isDemoModeEnabled } from "@/lib/env";
import { ROUTES } from "@/lib/paths";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Consulta recibida | Triumph Argentina",
  robots: {
    index: false,
    follow: false,
  },
};

type GraciasPageProps = {
  searchParams: Promise<{ ref?: string | string[] }>;
};

export default async function GraciasPage({ searchParams }: GraciasPageProps) {
  const params = await searchParams;
  const refValue = Array.isArray(params.ref) ? params.ref[0] : params.ref;
  const demoMode = isDemoModeEnabled();

  return (
    <>
      {demoMode ? <DemoBanner /> : null}
      <Header />
      <main className={styles.main}>
        <div className={styles.panel}>
          <p className={styles.eyebrow}>TRIUMPH ARGENTINA</p>
          <h1 className={styles.title}>RECIBIMOS TU CONSULTA.</h1>
          <p className={styles.lead}>
            Gracias por tu interés en Triumph. Nuestro equipo se pondrá en
            contacto con vos.
          </p>
          <p className={styles.note}>
            Abrir o recargar esta página no crea una consulta nueva ni dispara
            una conversión.
          </p>
          {refValue ? (
            <p className={styles.ref}>Constancia: {refValue}</p>
          ) : null}
          <Link className={styles.back} href={ROUTES.home}>
            VOLVER A LA LANDING →
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
