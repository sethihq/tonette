"use client";

import { useDeferredValue, useRef, type ReactNode } from "react";
import { buttonClass } from "@/components/button";
import { IconCheckmark1Small, IconPlay } from "@/components/icons";
import { SliderRow } from "@/components/slider-row";
import { Waveform } from "@/components/waveform";
import { controls, type SliderControl } from "@/lib/controls";
import type { Sound } from "@/lib/engine";
import { addCommand } from "@/lib/install";
import { animate } from "@/lib/motion";
import { packageName, packageVersion } from "@/lib/site";
import { current, edit, preview, resetSetting, useStudio } from "@/lib/store";
import { cn } from "@/lib/utils";

// The settings heard most, for a sound with a tone and for one without.
const KEYS: (keyof Sound)[] = [
  "pitch",
  "decay",
  "volume",
  "clickTone",
  "clickLength",
];
const sliders = KEYS.map((key) => controls.get(key)!).filter(
  (control): control is SliderControl => control.kind !== "choice",
);

/** Plays the panel's sound, and moves what was pressed with it. */
function usePlay<T extends HTMLElement>() {
  const pressed = useRef<T>(null);
  const { sound, silent } = current(useStudio());
  const play = () => {
    preview();
    if (pressed.current && !silent) animate(pressed.current, sound);
  };
  return { pressed, play };
}

/**
 * The panel in short, on the sound the real one has. It's the same on the page
 * and in the app, as that's the point. The app's is only there to look at.
 */
function ShortPanel({
  settings,
  className,
  ...rest
}: {
  settings: number;
  className?: string;
  inert?: boolean;
}) {
  const { name, sound, set } = current(useStudio());
  const { pressed, play } = usePlay<HTMLSpanElement>();
  return (
    <div
      {...rest}
      className={cn(
        "flex flex-col gap-1.5 rounded-3xl border border-toast-edge bg-toast p-3",
        className,
      )}
    >
      <p className="px-3 py-1 text-[13px]/5">{name}</p>
      <button
        type="button"
        aria-label={`Play ${name}`}
        onClick={play}
        className="flex h-13 items-center rounded-full bg-control pr-4 pl-2 text-muted-foreground inner-ring transition-colors duration-150 ease-out hover:bg-control-hover"
      >
        <span
          ref={pressed}
          className="mr-3 flex size-9 shrink-0 items-center justify-center rounded-full bg-fill text-foreground inner-ring"
        >
          <IconPlay size={16} />
        </span>
        <Waveform sound={sound} />
      </button>
      {sliders
        .filter(({ when }) => !when || when(sound))
        .slice(0, settings)
        .map((control) => (
          <SliderRow
            key={control.key}
            control={control}
            value={sound[control.key]}
            original={set[control.key]}
            onChange={(value) => edit(control.key, value)}
            onReset={() => resetSetting(control.key)}
          />
        ))}
    </div>
  );
}

/** What the command prints in a new Next.js app. */
function Terminal() {
  const { sounds, manager } = useStudio();
  // Not while a slider moves: it can wait until that's drawn.
  const command = addCommand(manager, useDeferredValue(sounds));
  const lines = [
    ["Install", `${packageName} ${packageVersion}`],
    ["Create", "app/sounds.ts"],
    ["Change", "app/layout.tsx"],
  ];
  return (
    <div className="flex flex-col gap-5 rounded-3xl bg-card px-6 py-7 font-mono text-xs/[1.5] text-muted-foreground">
      <p className="flex gap-2">
        <span aria-hidden>$</span>
        <span className="truncate text-foreground">{command}</span>
      </p>
      <dl className="flex flex-col gap-1.5">
        {lines.map(([verb, what]) => (
          <div key={verb} className="flex gap-4">
            <dt className="w-14">{verb}</dt>
            <dd className="text-foreground">{what}</dd>
          </div>
        ))}
      </dl>
      <p className="flex items-center gap-1.5 text-foreground">
        <IconCheckmark1Small size={14} className="-ml-1" />
        Your sounds are in.
      </p>
    </div>
  );
}

/** Someone's app while they work on it, with the panel over its corner. */
function App() {
  const { pressed, play } = usePlay<HTMLButtonElement>();
  return (
    <div className="overflow-hidden rounded-3xl bg-card px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="rounded-t-2xl border border-b-0 border-toast-edge bg-background">
        <div className="relative flex h-10 items-center border-b px-4">
          <span aria-hidden className="flex gap-1.5">
            {[0, 1, 2].map((dot) => (
              <span key={dot} className="size-2 rounded-full bg-fill" />
            ))}
          </span>
          <span className="absolute inset-x-0 text-center font-mono text-[11px] text-muted-foreground">
            localhost:3000
          </span>
        </div>
        <div className="flex justify-between gap-6 p-3 max-sm:flex-col">
          <div className="flex flex-1 flex-col items-start p-3 sm:pt-5">
            <span aria-hidden className="h-2 w-20 rounded-full bg-label" />
            <span
              aria-hidden
              className="mt-4 h-1.5 w-32 rounded-full bg-fill"
            />
            <span
              aria-hidden
              className="mt-2 h-1.5 w-24 rounded-full bg-fill"
            />
            <button
              ref={pressed}
              type="button"
              onClick={play}
              className={buttonClass("primary", "mt-6")}
            >
              Save changes
            </button>
          </div>
          <ShortPanel inert settings={2} className="w-54 shrink-0 self-end" />
        </div>
      </div>
    </div>
  );
}

const steps: { title: string; about: string; stage: ReactNode }[] = [
  {
    title: "Design it here",
    about: "Press a sound on this page and change it until it’s yours.",
    stage: (
      <div className="flex justify-center rounded-3xl bg-card px-4 py-8">
        <ShortPanel settings={3} className="w-full max-w-72" />
      </div>
    ),
  },
  {
    title: "Run one command",
    about:
      "The code at its end holds your sounds, exactly as they are now. It asks before it changes anything.",
    stage: <Terminal />,
  },
  {
    title: "Keep tuning in your app",
    about:
      "The same panel floats over your own app, on localhost only. The people who use your app never see it.",
    stage: <App />,
  },
];

/** What happens from here to someone's own app, on the sound they're editing. */
export function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="flex flex-col gap-10"
    >
      <div className="flex flex-col gap-1">
        <h2 id="how-title" className="text-title">
          How it works
        </h2>
        <p className="text-body text-pretty">
          You take the panel with you. Change the sound in the first step, and
          the other two change with it.
        </p>
      </div>
      <ol className="flex flex-col gap-10">
        {steps.map(({ title, about, stage }, i) => (
          <li key={title} className="flex flex-col gap-3">
            <div>
              <h3 className="text-sm/[1.5]">
                <span aria-hidden className="mr-2 text-muted-foreground">
                  {i + 1}
                </span>
                {title}
              </h3>
              <p className="text-body text-pretty">{about}</p>
            </div>
            {stage}
          </li>
        ))}
      </ol>
    </section>
  );
}
