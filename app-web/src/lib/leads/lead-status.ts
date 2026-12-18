import t from "@/components/admin/AdminTriumphPages.module.css";

export const LEAD_STATUS_OPTIONS = [
  { value: "RECEIVED", label: "Recibida" },
  { value: "PROCESSING", label: "En proceso" },
  { value: "CLOSED", label: "Cerrada" },
] as const;

export type LeadStatusValue = (typeof LEAD_STATUS_OPTIONS)[number]["value"];

export function leadStatusLabel(status: string) {
  if (status === "PROCESSING") return "En proceso";
  if (status === "CLOSED") return "Cerrada";
  return "Recibida";
}

export function leadStatusBadgeClass(status: string) {
  if (status === "PROCESSING") return t.badgeProcessing;
  if (status === "CLOSED") return t.badgeClosed;
  return t.badgeReceived;
}