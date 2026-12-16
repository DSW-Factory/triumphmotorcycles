import { getServerApiBaseUrl } from "@/config/api";
import type { PublicFormConfig } from "./types";

type ApiResponse = {
  ok: boolean;
  publication?: PublicFormConfig;
};

export async function fetchPublishedForm(): Promise<PublicFormConfig | null> {
  const base = getServerApiBaseUrl();
  if (!base) {
    return null;
  }

  try {
    const response = await fetch(`${base}/api/public/form`, {
      next: { revalidate: 60 },
    });
    if (!response.ok) {
      return null;
    }
    const body = (await response.json()) as ApiResponse;
    return body.publication ?? null;
  } catch {
    return null;
  }
}