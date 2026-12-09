import Image from "next/image";
import Link from "next/link";
import { withBasePath } from "@/config/site";
import { campaign, type BrandAsset } from "@/content/campaign";
import styles from "./BrandMark.module.css";

type BrandMarkProps = {
  /** `dark` = fondo negro (lockup blanco). `light` = fondo claro cuando exista variante. */
  surface?: "dark" | "light";
};

function pickLockup(surface: "dark" | "light"): BrandAsset | null {
  if (surface === "light" && campaign.brand.lockupOnLight) {
    return campaign.brand.lockupOnLight;
  }
  return campaign.brand.lockupOnDark;
}

export function BrandMark({ surface = "dark" }: BrandMarkProps) {
  const lockup = pickLockup(surface);
  const label = `${campaign.brand.name} Argentina, inicio`;

  return (
    <Link href="/" className={styles.link} aria-label={label}>
      {lockup ? (
        <Image
          className={styles.logo}
          src={withBasePath(lockup.src)}
          alt={lockup.alt}
          width={lockup.width}
          height={lockup.height}
          priority={surface === "dark"}
          unoptimized={lockup.src.endsWith(".svg")}
        />
      ) : (
        <span className={styles.fallback} aria-hidden="true">
          {campaign.brand.name}
        </span>
      )}
    </Link>
  );
}