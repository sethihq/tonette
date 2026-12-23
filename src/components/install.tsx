"use client";

import { useDeferredValue, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { OutsideLink } from "@/components/outside-link";
import { Segmented } from "@/components/segmented";
import { designOf, installText, readyText, type Method } from "@/lib/install";
import { guideUrl } from "@/lib/site";
import { setMethod, useStudio } from "@/lib/store";
import { cn } from "@/lib/utils";

const METHODS: { value: Method; label: string }[] = [
  { value: "agent", label: "Agent" },
  { value: "manual", label: "Manual" },
];

const ABOUT: Record<Method, string> = {
  agent:
    "Your agent adds a toolbar on localhost, then suggests where success, error and the like fit. You choose which.",
  manual: "On localhost, a toolbar comes with it.",
};

/**
 * The sounds as they are here, in someone's project: one line for their coding
 * agent, or for them to run.
 */
export function Install({ canSave }: { canSave: boolean }) {
  const { sounds, method } = useStudio();
  // Not while a slider moves: it can wait until that's drawn.
  const made = designOf(useDeferredValue(sounds));
  const design = canSave ? made : null;
  const name = method === "agent" ? "link" : "code";
  // The design that couldn't be saved, until it's another one.
  const [failed, setFailed] = useState<string>();

  const ready = () => {
    const design = canSave ? designOf(sounds) : null;
    const text = readyText(method, design);
    setFailed(undefined);
    if (typeof text !== "string") text.catch(() => setFailed(design?.code));
    return text;
  };

  return (
    <section
      id="install"
      aria-labelledby="install-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="install-title" className="text-title">
          Install
        </h2>
        <p className="text-body text-pretty">
          {method === "agent"
            ? "Paste this to your coding agent, and your React app has these sounds."
            : "Run this in your React app’s folder, and it has these sounds."}
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl bg-card">
        <div className="flex items-center justify-between border-b p-3">
          <Segmented
            label="Who sets it up"
            options={METHODS}
            value={method}
            onChange={setMethod}
            bare
            className="w-40"
          />
          <CopyButton variant="primary" label="Copy" text={ready} />
        </div>
        <p
          // Copied by hand, the link has to lead somewhere too.
          onCopy={() => void Promise.resolve(ready()).catch(() => {})}
          className={cn(
            "min-h-18 px-5 py-4 text-pretty wrap-anywhere text-foreground max-sm:min-h-24",
            method === "agent" ? "text-sm/[1.5]" : "font-mono text-xs/[1.7]",
          )}
        >
          {installText(method, design)}
        </p>
      </div>

      <p className="text-body text-pretty">
        {made && !canSave ? (
          <span className="text-foreground">
            Your changes can’t be saved yet, so this has the original
            sounds.{" "}
          </span>
        ) : failed && failed === design?.code ? (
          <span role="status" className="text-foreground">
            Your design couldn’t be saved, so its {name} leads nowhere yet.
            Press Copy to try again.{" "}
          </span>
        ) : (
          design && `Copying saves your design under that ${name}. `
        )}
        {ABOUT[method]} <OutsideLink href={guideUrl}>The guide</OutsideLink> has
        the rest.
      </p>
    </section>
  );
}
