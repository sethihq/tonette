import { canSave, isDesign, MOST, saveDesign } from "@/lib/designs";
import { isElsewhere, maySave, tooMany } from "@/lib/rate-limit";

const refuse = (error: string, status: number) =>
  Response.json({ error }, { status });

/** Saves a design, sent as its long code, and gives its short one. */
export async function POST(request: Request) {
  if (isElsewhere(request)) return refuse("Only for this site", 403);
  if (!canSave) return refuse("Nothing can be saved yet", 503);
  if (!maySave(request)) return tooMany();
  if (Number(request.headers.get("content-length")) > MOST)
    return refuse("Too much", 413);
  const design = await request.text();
  // Only names and values we know, so this can't be used to keep anything else.
  if (!isDesign(design)) return refuse("Not a design", 400);
  try {
    return Response.json({ code: await saveDesign(design) });
  } catch {
    return refuse("Couldn’t save it", 502);
  }
}
