import { canSave, readDesign } from "@/lib/designs";
import { referenceTo } from "@/lib/install";
import { agentSteps } from "@/lib/prompt";
import { mayOpen, tooMany } from "@/lib/rate-limit";
import { isShortCode } from "@/lib/short-code";

const text = (body: string, status = 200) =>
  new Response(body, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
      Vary: "Accept, Sec-Fetch-Dest",
    },
  });

/** Someone in a browser, and not an agent or a script that reads the link. */
function isPerson({ headers }: Request) {
  const what = headers.get("sec-fetch-dest");
  return what
    ? what === "document"
    : !!headers.get("accept")?.startsWith("text/html");
}

/**
 * The link to a design: tonette.maybepratik.com/s/k7f2x9ab. People get the
 * site with it open, and a coding agent gets the steps to set it up.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  if (isPerson(request))
    // Which says so itself if there's none.
    return new Response(null, {
      status: 307,
      headers: {
        Location: `/?s=${encodeURIComponent(code)}`,
        "Cache-Control": "no-store",
        Vary: "Accept, Sec-Fetch-Dest",
      },
    });
  if (!mayOpen(request)) return tooMany();
  try {
    if (!canSave) throw new Error();
    if (!isShortCode(code) || !(await readDesign(code)))
      return text(
        "There’s no design at this link. Ask for the link again: it may have been cut short. Don’t make up another code.\n",
        404,
      );
  } catch {
    return text(
      "This design can’t be read right now. Try again in a minute.\n",
      503,
    );
  }
  const { host } = new URL(request.url);
  return text(agentSteps(referenceTo(code, host)));
}
