import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { PUBLIC_FORM_CACHE_TAG } from "@/lib/form/public-form-cache";

export const dynamic = "force-dynamic";

/**
 * Optional webhook for the API after publish (set FRONTEND_REVALIDATE_URL + REVALIDATE_FORM_SECRET).
 * Same tag/path invalidation as the server action used from /admin/form.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.REVALIDATE_FORM_SECRET;
  if (!expected) {
    return NextResponse.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const provided =
    request.headers.get("x-revalidate-secret") ?? request.nextUrl.searchParams.get("secret");
  if (!provided || provided !== expected) {
    return NextResponse.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  revalidateTag(PUBLIC_FORM_CACHE_TAG, "max");
  revalidatePath("/");
  revalidatePath("/contacto");

  return NextResponse.json({ ok: true, revalidated: true });
}