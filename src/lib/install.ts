import { toCode, type CodedSounds } from "./code";
import type { Sounds } from "./match";
import { same } from "./saved";
import { shortCode } from "./short-code";
import { host as site, packageName } from "./site";
import { originals } from "./sounds";

/** Who sets it up: someone's coding agent, or they themselves. */
export const methods = ["agent", "manual"] as const;
export type Method = (typeof methods)[number];

/** During development a design is only on this computer. */
const isLocal = process.env.NODE_ENV === "development";

const linkTo = (code: string, host: string) =>
  `${isLocal ? host : site}/s/${code}`;

/** How the command is told which design: its code, or a local link to it. */
export const referenceTo = (code: string, host: string) =>
  isLocal ? linkTo(code, host) : code;

export interface Design {
  /** What's saved (code.ts). */
  design: string;
  /** Its name. */
  code: string;
}

/** Someone's sounds as something to save, or null if they're the package's. */
export function designOf(sounds: Sounds): Design | null {
  if (same(sounds, originals)) return null;
  const design = toCode(sounds satisfies CodedSounds);
  return { design, code: shortCode(design) };
}

/** What people copy. It's as long however much they changed. */
export function installText(method: Method, design: Design | null) {
  const host = isLocal && design ? window.location.host : site;
  if (method === "manual")
    return `npx ${packageName} add${design ? ` ${referenceTo(design.code, host)}` : ""}`;
  return `Install ${packageName} and set it up in my app${design ? ` with ${linkTo(design.code, host)}` : ""}`;
}

const saved = new Set<string>();
/** Notes that a design is on the site already. */
export const isSaved = (code: string) => saved.add(code);

/** Puts a design on the site, so that its link leads somewhere. */
async function save({ design, code }: Design) {
  const response = await fetch("/s", {
    method: "POST",
    body: design,
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error("It couldn't be saved");
  saved.add(code);
}

/**
 * The text once what it links to is there. At once if there's nothing to
 * save, and it fails if that can't be done, so no dead link is ever copied.
 */
export function readyText(method: Method, design: Design | null) {
  const text = installText(method, design);
  if (!design || saved.has(design.code)) return text;
  return save(design).then(() => text);
}
