import type { ReactNode } from "react";
import { packageName } from "@/lib/site";

// Drawn on 152 by 104, flat, in the site's own colours. They show the same
// thing three times, the panel, so that it's clear it comes along.

const WAVE = [5, 9, 16, 22, 18, 13, 15, 10, 7, 8, 5, 4, 3, 2];

/** The panel in small: a waveform and what's under it, from its corner. */
function SmallPanel({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width="58"
        height="66"
        rx="8"
        className="fill-toast stroke-toast-edge"
      />
      {WAVE.map((height, i) => (
        <rect
          key={i}
          x={8.5 + i * 3}
          y={18 - height / 2}
          width="1.5"
          height={height}
          rx="0.75"
          className="fill-knob"
        />
      ))}
      {[30, 19, 37].map((fill, i) => (
        <g key={fill} transform={`translate(7 ${34 + i * 9})`}>
          <rect width="44" height="6" rx="3" className="fill-control" />
          <rect width={fill} height="6" rx="3" className="fill-fill" />
          <rect
            x={fill - 3.5}
            y="1.5"
            width="1.5"
            height="3"
            rx="0.75"
            className="fill-knob"
          />
        </g>
      ))}
    </g>
  );
}

function Picture({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 152 104" fill="none" aria-hidden className="block w-full">
      {children}
    </svg>
  );
}

const steps = [
  {
    title: "Design it here",
    about: "Press any sound on this page and change it in the panel.",
    picture: (
      <Picture>
        <rect
          x="16"
          y="45"
          width="42"
          height="15"
          rx="7.5"
          className="fill-primary"
        />
        <rect
          x="28"
          y="51.5"
          width="18"
          height="2"
          rx="1"
          className="fill-primary-foreground"
        />
        <path
          d="M58 52.5h20"
          strokeDasharray="1.5 3"
          strokeLinecap="round"
          className="stroke-muted-foreground"
        />
        <SmallPanel x={78} y={19} />
      </Picture>
    ),
  },
  {
    title: "Run one command",
    about: "It adds your sounds to your project, and the panel too.",
    picture: (
      <Picture>
        <rect
          x="16"
          y="23"
          width="120"
          height="58"
          rx="8"
          className="fill-control stroke-border"
        />
        <text x="26" y="41" fontSize="8" className="fill-foreground font-mono">
          npx {packageName} add
        </text>
        {[0, 1].map((i) => (
          <g key={i} transform={`translate(26 ${52 + i * 12})`}>
            <path
              d="m0.5 2.8 2 2 4-4.3"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stroke-foreground"
            />
            <rect
              x="12"
              y="1.5"
              width={i ? 44 : 62}
              height="2.5"
              rx="1.25"
              className="fill-label"
            />
          </g>
        ))}
      </Picture>
    ),
  },
  {
    title: "Tune it in your app",
    about: "The panel floats in your own app, on localhost only.",
    picture: (
      <Picture>
        <path
          d="M16.5 104V22.5a8 8 0 0 1 8-8h103a8 8 0 0 1 8 8V104"
          className="stroke-toast-edge"
        />
        <path d="M16.5 28.5h119" className="stroke-toast-edge" />
        {[24, 29.5, 35].map((x) => (
          <circle key={x} cx={x} cy="21.5" r="1.5" className="fill-label" />
        ))}
        <text
          x="76"
          y="24"
          fontSize="6.5"
          textAnchor="middle"
          className="fill-muted-foreground font-mono"
        >
          localhost
        </text>
        <rect
          x="25"
          y="38"
          width="30"
          height="3"
          rx="1.5"
          className="fill-knob"
        />
        <rect
          x="25"
          y="47"
          width="34"
          height="2.5"
          rx="1.25"
          className="fill-label"
        />
        <rect
          x="25"
          y="53"
          width="27"
          height="2.5"
          rx="1.25"
          className="fill-label"
        />
        <rect
          x="25"
          y="63"
          width="28"
          height="11"
          rx="5.5"
          className="fill-fill"
        />
        <SmallPanel x={72} y={34} />
      </Picture>
    ),
  },
];

/** What happens from here to someone's own app, in three steps. */
export function HowItWorks() {
  return (
    <section
      id="how"
      aria-labelledby="how-title"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col gap-1">
        <h2 id="how-title" className="text-title">
          How it works
        </h2>
        <p className="text-body text-pretty">
          You take the panel with you. It opens in your own app while you work
          on it, and the people who use your app never see it.
        </p>
      </div>
      <ol className="grid gap-x-3 gap-y-4 sm:grid-cols-3">
        {steps.map(({ title, about, picture }) => (
          <li
            key={title}
            className="flex gap-4 max-sm:items-center sm:flex-col sm:gap-3"
          >
            <div className="overflow-hidden rounded-3xl bg-card max-[359px]:w-28 max-sm:w-38 max-sm:shrink-0">
              {picture}
            </div>
            <div className="sm:px-1">
              <h3 className="text-sm/[1.5]">{title}</h3>
              <p className="text-[13px]/[1.5] text-pretty text-muted-foreground">
                {about}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
