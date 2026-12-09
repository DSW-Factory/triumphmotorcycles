import styles from "./SkipLink.module.css";

type SkipLinkProps = {
  href: string;
  label: string;
};

export function SkipLink({ href, label }: SkipLinkProps) {
  return (
    <a className={styles.skip} href={href}>
      {label}
    </a>
  );
}
