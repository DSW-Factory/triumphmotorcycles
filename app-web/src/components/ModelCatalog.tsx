"use client";

import type { CatalogModel } from "@/lib/catalog/types";
import { ROUTES } from "@/lib/paths";
import styles from "./ModelCatalog.module.css";

type ModelCatalogProps = {
  models: CatalogModel[];
  onSelectModel: (modelId: string) => void;
};

export function ModelCatalog({ models, onSelectModel }: ModelCatalogProps) {
  return (
    <section className={styles.section} aria-labelledby="models-heading">
      <div className={styles.inner}>
        <p className={styles.eyebrow}>ENCONTRÁ TU PRÓXIMA MOTO</p>
        <h2 id="models-heading" className={styles.title}>
          ELEGÍ TU TRIUMPH.
        </h2>
        <p className={styles.lead}>
          Seleccioná un modelo para completar tu consulta. También podés
          elegirlo directamente en el formulario.
        </p>
        <ul className={styles.grid}>
          {models.map((model) => (
            <li key={model.id} className={styles.card}>
              <p className={styles.modelName}>{model.name}</p>
              <a
                className={styles.link}
                href={ROUTES.formAnchor}
                onClick={() => onSelectModel(model.id)}
              >
                CONSULTAR ESTE MODELO →
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
