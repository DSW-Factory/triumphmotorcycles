"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { PUBLIC_FORM_CACHE_TAG } from "@/lib/form/public-form-cache";

/** Bust cached public form fetches after a new publication (same Vercel deployment). */
export async function revalidatePublishedFormCache(): Promise<void> {
  revalidateTag(PUBLIC_FORM_CACHE_TAG, "max");
  revalidatePath("/");
  revalidatePath("/contacto");
}