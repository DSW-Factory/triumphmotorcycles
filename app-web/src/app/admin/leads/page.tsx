"use client";

import { useEffect, useState } from "react";
import { adminFetch } from "@/lib/api/admin-client";
import styles from "../admin.module.css";

type LeadsResponse = {
  items: Array<{
    id: string;
    submissionNumber: number;
    submittedAt: string;
    status: string;
    publicationVersion: number;
    preview: { firstName: string; lastName: string; email: string; phone: string };
  }>;
};

export default function AdminLeadsPage() {
  const [items, setItems] = useState<LeadsResponse["items"]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    void adminFetch<LeadsResponse>("/api/admin/leads?page=1&pageSize=50")
      .then((data) => setItems(data.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Error"));
  }, []);

  if (error) return <p className={styles.error}>{error}</p>;

  return (
    <section aria-labelledby="admin-leads-title">
      <h1 id="admin-leads-title">Solicitudes</h1>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>#</th>
            <th>Fecha</th>
            <th>Contacto</th>
            <th>Email</th>
            <th>Teléfono</th>
            <th>Versión</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.submissionNumber}</td>
              <td>{new Date(item.submittedAt).toLocaleString("es-AR")}</td>
              <td>
                {item.preview.firstName} {item.preview.lastName}
              </td>
              <td>{item.preview.email}</td>
              <td>{item.preview.phone}</td>
              <td>v{item.publicationVersion}</td>
              <td>{item.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}