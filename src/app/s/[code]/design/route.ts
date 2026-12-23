import { canSave, readDesign } from "@/lib/designs";
import { mayOpen, tooMany } from "@/lib/rate-limit";
import { isShortCode } from "@/lib/short-code";

const text = (body: string, status: number, cache = "no-store") =>
  new Response(body, {
    status,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": cache,
      "X-Robots-Tag": "noindex",
    },
  });

/** A saved design as its long code, for `npx tonette add` and the page. */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  if (!isShortCode(code)) return text("There’s no design here.", 404);
  if (!canSave) return text("Designs can’t be read right now.", 503);
  if (!mayOpen(request)) return tooMany();
  try {
    const design = await readDesign(code);
    // A code never gets another design, so this never changes.
    return design
      ? text(design, 200, "public, max-age=31536000, immutable")
      : text("There’s no design here.", 404);
  } catch {
    return text("Couldn’t read it.", 502);
  }
}
