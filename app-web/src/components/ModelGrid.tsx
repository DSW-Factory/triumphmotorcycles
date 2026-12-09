import { MODELS_SECTION_ID } from "@/config/site";
import { campaign } from "@/content/campaign";
import type { CatalogModel } from "@/lib/catalog";
import { Media } from "./Media";
import styles from "./ModelGrid.module.css";

type ModelGridProps = {
  models: CatalogModel[];
  selectedModelId: string;
  onSelect: (modelId: string) => void;
};

export function ModelGrid({ models, selectedModelId, onSelect }: ModelGridProps) {
  const content = campaign.models;

  return (
    <section
      id={MODELS_SECTION_ID}
      className={styles.section}
      aria-labelledby="models-title"
    >
      <div className={styles.inner}>
        <header className={styles.intro}>
          <p className={styles.eyebrow}>{content.eyebrow}</p>
          <h2 id="models-title" className={styles.title}>
            {content.title}
          </h2>
          <p className={styles.description}>{content.description}</p>
        </header>

        <ul className={styles.grid}>
          {models.map((model) => {
            const selected = model.id === selectedModelId;
            const nameId = `model-name-${model.id}`;
            return (
              <li
                key={model.id}
                className={`${styles.card} ${selected ? styles.cardSelected : ""}`}
              >
                <Media
                  image={model.image}
                  pendingLabel={content.imagePendingLabel}
                  tone="light"
                  ratio="card"
                  sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                />
                <div className={styles.body}>
                  <div className={styles.heading}>
                    <h3 id={nameId} className={styles.name}>
                      {model.name}
                    </h3>
                    {selected ? (
                      <span className={styles.badge}>{content.selectedLabel}</span>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    className={styles.button}
                    aria-describedby={nameId}
                    onClick={() => onSelect(model.id)}
                  >
                    {content.cardCta}
                    <span aria-hidden="true" className={styles.arrow}>
                      →
                    </span>
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}