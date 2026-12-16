import styles from "./LeadForm.module.css";

type LeadSplitFormIntroProps = {
  titleLines: readonly [string, string];
  description: string;
  reviewNotice: string;
  requiredHint: string;
};

export function LeadSplitFormIntro({
  titleLines,
  description,
  reviewNotice,
  requiredHint,
}: LeadSplitFormIntroProps) {
  return (
    <header className={styles.intro}>
      <span className={styles.titleAccent} aria-hidden="true" />
      <h1 id="form-title" className={styles.title}>
        <span>{titleLines[0]}</span>
        <span>{titleLines[1]}</span>
      </h1>
      <p className={styles.description}>{description}</p>
      <p className={styles.reviewNotice}>{reviewNotice}</p>
      <p className={styles.requiredHintStandalone}>{requiredHint}</p>
    </header>
  );
}