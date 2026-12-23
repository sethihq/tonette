import { fromCode, toCode } from "./code";
import { shortCode } from "./short-code";

// Where saved designs are kept, on the server. Only the sounds are, as their
// long code: nothing about who made them, and not the site they were matched
// to. They stay for good, as they're in people's projects and messages.
//
// It's a Redis database that Vercel connects, which sets these two. Until it
// has, nothing can be saved, and the page offers no links.

const url = process.env.KV_REST_API_URL;
const token = process.env.KV_REST_API_TOKEN;

/** In development they're in memory, until the server restarts. */
const memory =
  process.env.NODE_ENV === "development" && !url
    ? ((globalThis as { designs?: Map<string, string> }).designs ??= new Map())
    : null;

export const canSave = !!memory || !!(url && token);

/** Far more than every setting of every sound takes. */
export const MOST = 20_000;

async function redis(...command: string[]): Promise<string | null> {
  if (!url || !token) throw new Error("No storage is connected");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`The storage said ${response.status}`);
  return ((await response.json()) as { result: string | null }).result;
}

const keyOf = (code: string) => `design:${code}`;

/** The long code of a saved design, or null if there's none by that name. */
export async function readDesign(code: string): Promise<string | null> {
  return memory ? (memory.get(code) ?? null) : redis("GET", keyOf(code));
}

/** Whether this is a design as the site writes it, and nothing else. */
export function isDesign(text: string) {
  try {
    return text.length <= MOST && toCode(fromCode(text)) === text;
  } catch {
    return false;
  }
}

/** Saves a design and gives its name. Never replaces another one. */
export async function saveDesign(design: string): Promise<string> {
  const code = shortCode(design);
  if (memory) {
    if (!memory.has(code)) memory.set(code, design);
  } else if (await redis("SET", keyOf(code), design, "NX")) return code;
  if ((await readDesign(code)) !== design)
    throw new Error("Another design has that name");
  return code;
}
