import type { Metadata } from "next";
import Link from "next/link";
import { ReviewBanner } from "@/components/ReviewBanner";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { campaign } from "@/content/campaign";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: `${campaign.thanks.title} | Triumph Argentina`,
  robots: { index: false, follow: false },
};

/**
 * Maqueta visual. Visitarla no registra ni confirma ninguna consulta, y en esta
 * etapa el formulario no redirige aquí.
 */
export default function ThanksPage() {
  const content = campaign.thanks;

  return (
    <>
      <ReviewBanner message={content.mockNotice} />
      <SiteHeader formOnPage={false} />
      <main className={styles.main}>
        <div className={styles.inner}>
          <h1 className={styles.title}>{content.title}</h1>
          <p className={styles.description}>{content.description}</p>
          <Link className={styles.back} href="/">
            {content.back}
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
