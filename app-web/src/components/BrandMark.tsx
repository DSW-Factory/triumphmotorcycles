import Image from "next/image";
import Link from "next/link";
import { withBasePath } from "@/config/site";
import { campaign } from "@/content/campaign";
import styles from "./BrandMark.module.css";

/**
 * Logo oficial cuando `campaign.brand.logo` está definido (variante negativa
 * para fondo negro). Mientras falte, muestra el nombre en texto plano y lo
 * identifica como pendiente: no se redibuja ni se imita el logotipo.
 */
export function BrandMark() {
  const { logo, name, logoPendingLabel } = campaign.brand;

  return (
    <Link href="/" className={styles.link} aria-label={`${name} Argentina, inicio`}>
      {logo ? (
        <Image
          className={styles.logo}
          src={withBasePath(logo.src)}
          alt=""
          width={logo.width}
          height={logo.height}
        />
      ) : (
        <span className={styles.placeholder} aria-hidden="true">
          <span className={styles.name}>{name}</span>
          <span className={styles.pending}>{logoPendingLabel}</span>
        </span>
      )}
    </Link>
  );
}
