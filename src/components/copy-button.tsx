"use client";

import {
  IconCheckmark1Small,
  IconSquareBehindSquare1,
} from "@/components/icons";
import { useEffect, useRef, useState } from "react";
import { buttonClass } from "@/components/button";
import { Swap } from "@/components/swap";

type Said = "Saving…" | "Copied" | "Couldn’t copy" | "Couldn’t save";

/** Puts text in the clipboard, or leaves it as it was if there's none to have. */
function write(text: string | Promise<string>) {
  if (typeof text === "string") return navigator.clipboard.writeText(text);
  // Safari only allows this right at the press, so it gets the promise.
  const type = "text/plain";
  const blob = text.then((text) => new Blob([text], { type }));
  return navigator.clipboard.write([new ClipboardItem({ [type]: blob })]);
}

/** Copies text, and says so for two seconds. */
export function CopyButton({
  text,
  label,
  variant = "quiet",
  className,
}: {
  /** A promise is for what has to be saved first. */
  text: () => string | Promise<string>;
  label: string;
  variant?: "primary" | "quiet";
  className?: string;
}) {
  const [shown, setShown] = useState(false);
  const [said, setSaid] = useState<Said>("Copied");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const busy = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  const say = (what: Said) => {
    clearTimeout(timer.current);
    setSaid(what);
    setShown(true);
  };
  const copy = async () => {
    if (busy.current) return;
    busy.current = true;
    const ready = text();
    const saving = Promise.resolve(ready).then(
      () => true,
      () => false,
    );
    if (typeof ready !== "string") say("Saving…");
    try {
      await write(ready);
      say("Copied");
    } catch {
      say((await saving) ? "Couldn’t copy" : "Couldn’t save");
    }
    busy.current = false;
    timer.current = setTimeout(() => setShown(false), 2000);
  };

  return (
    <button
      type="button"
      data-sound="copy"
      onClick={copy}
      className={buttonClass(variant, className)}
    >
      <Swap
        swapped={shown}
        to={
          <>
            {said === "Copied" && <IconCheckmark1Small size={14} />}
            {said}
          </>
        }
      >
        <IconSquareBehindSquare1 size={14} />
        {label}
      </Swap>
      <span aria-live="polite" className="sr-only">
        {shown && said}
      </span>
    </button>
  );
}
