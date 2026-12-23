"use client";

import { useEffect, useState } from "react";
import { buttonClass } from "@/components/button";
import { IconArrowUndoUp } from "@/components/icons";
import { fromCode } from "@/lib/code";
import { isSaved } from "@/lib/install";
import { shortCode } from "@/lib/short-code";
import { openDesign, opened, undo, useStudio } from "@/lib/store";

type Said = "opening" | "open" | "missing" | "failed";

const WORDS: Record<Said, string> = {
  opening: "Opening the design…",
  open: "This is the design from your link",
  missing: "There’s no design at that link",
  failed: "The design couldn’t be opened. Reload to try again.",
};

/** The code in the page's address, which a link to a design leads to. */
const codeHere = () => new URLSearchParams(location.search).get("s");

async function open(code: string): Promise<Said> {
  try {
    const response = await fetch(`/s/${encodeURIComponent(code)}/design`);
    if (response.status === 404) return "missing";
    const design = await response.text();
    if (!response.ok || shortCode(design) !== code) return "failed";
    openDesign(fromCode(design));
    isSaved(code);
    return "open";
  } catch {
    return "failed";
  }
}

let opening: Promise<Said> | undefined;

/** Opens the design someone followed a link to. Undo brings theirs back. */
export function OpenDesign() {
  const [said, setSaid] = useState<Said>();
  const studio = useStudio();

  useEffect(() => {
    const code = codeHere();
    if (!code) return;
    // Only once, also when React runs this twice.
    opening ??= open(code);
    let here = true;
    const slow = setTimeout(() => setSaid("opening"), 300);
    opening.then((result) => {
      clearTimeout(slow);
      if (!here) return;
      setSaid(result);
      // Reloading must not open it again, over what's changed since.
      if (result !== "failed")
        history.replaceState(null, "", location.pathname + location.hash);
    });
    return () => {
      here = false;
      clearTimeout(slow);
    };
  }, []);

  const undoes = said === "open" && opened(studio);
  if (!said || (said === "open" && !undoes)) return null;
  return (
    <div className="flex h-10 items-center gap-2.5 rounded-full bg-control pr-1 pl-4 inner-ring transition-opacity duration-200 ease-out starting:opacity-0">
      <p role="status" className="min-w-0 flex-1 truncate text-sm">
        {WORDS[said]}
      </p>
      {undoes && (
        <button
          type="button"
          onClick={() => undo()}
          className={buttonClass("icon", "w-auto gap-1.5 px-3")}
        >
          <IconArrowUndoUp size={16} />
          Undo
        </button>
      )}
    </div>
  );
}
