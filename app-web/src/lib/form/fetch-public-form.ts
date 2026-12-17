import { getServerApiBaseUrl } from "@/config/api";
import { PUBLIC_FORM_CACHE_TAG } from "@/lib/form/public-form-cache";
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
      cache: "force-cache",
      next: { tags: [PUBLIC_FORM_CACHE_TAG] },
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