import styles from "./ReviewBanner.module.css";

type ReviewBannerProps = {
  message: string;
};

export function ReviewBanner({ message }: ReviewBannerProps) {
  return (
    <div className={styles.banner} role="note">
      <p className={styles.text}>{message}</p>
    </div>
  );
}
