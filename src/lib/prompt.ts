import type { Sound } from "./engine";
import { packageName } from "./site";
import type { SoundId } from "./sounds";
import { soundsCode } from "./sounds-code";

// What people paste to their coding agent. It has to be enough for one that
// has never heard of this. The toolbar's prompt (toolbar/prompt.ts) is about
// changes in an app that has the package already, and shares what's here.

/**
 * The file with someone's sounds. A setting that has its default isn't in it,
 * so the engine's defaults can never change.
 */
export const soundsFile = (sounds: Record<string, Sound>) =>
  `import type { SoundSet } from "${packageName}";\n\n${soundsCode(sounds)} satisfies SoundSet;\n`;

/** How to treat the values in it. */
export const EXACTLY =
  "Use the values exactly as they are. Don't round them or leave any out. A setting that isn't listed has its default. The file's name, quotes and formatting can follow the project's style.";

export const LIMITS = [
  "Change nothing else: no other behaviour, styles or text.",
  "Don't commit.",
];

/** The step where the sounds go into `<Sounds />`, but not what's in them. */
export const WHERE = `If it already has a \`sounds\` prop, update what that prop is given. If it doesn't, make a file called \`sounds\` near it, and pass it in as \`<Sounds sounds={sounds} />\`. Keep its other props. There must be only one such object in the project.`;

/** For what an app has to say itself, with when to use it. */
const MOMENTS = [
  ["success", "something went through: a save, a payment, a sign-up"],
  ["complete", "something that took a while is done: an upload, an export"],
  ["failure", "something broke or didn't go through"],
  ["error", "a short no: a field that isn't right"],
  ["warning", "something needs attention before it goes wrong"],
  ["info", "a neutral message appears"],
  ["notify", "a notification arrives by itself"],
  ["send", "a message or a form is on its way"],
  ["receive", "a message comes in"],
  ["delete", "something is gone"],
  ["undo", "a step back"],
  ["copy", "something was copied"],
  ["add", "something goes into a bag or a list"],
  ["like", "a like or a favourite"],
  ["achievement", "a rare moment worth celebrating"],
] as const satisfies readonly (readonly [SoundId, string])[];

/**
 * How a coding agent sets it up. The link to a design gives this, with which
 * one it is, and the package's README has it without (package/test.mjs checks
 * that they're the same).
 */
export const agentSteps = (
  reference?: string,
) => `# Set up Tonette in this project

Tonette gives a React app its interface sounds, with the npm package \`${packageName}\`. Every sound is made by code as it plays, so there are no audio files. One component, \`<Sounds />\`, goes in the root layout once. Buttons, switches, checkboxes, tabs, menus, dialogs, accordions and sliders then sound by themselves, with no handlers. In development it also shows a small toolbar for changing the sounds in the app. Production builds leave that out.

## 1. Run this

Run it in the folder of the app that renders the page:

\`\`\`bash
npx ${packageName}@latest add ${reference ? `${reference} ` : ""}--yes
\`\`\`

It installs \`${packageName}\` with the package manager the project uses${reference ? `, saves the sounds of design \`${reference}\` in a file` : ""} and adds \`<Sounds />\` to the root layout. A project that has it already is only updated. If it says that something is left to add by hand, add exactly that. If it fails, say what it said, and don't write any sounds yourself.

${reference ? "The sounds file is someone's design, so don't change, round or reformat the values in it." : "There's no sounds file, as the package plays its own sounds. If you were given a link to a design, like `tonette.maybepratik.com/s/k7f2x9ab`, put its last part after `add`: `npx tonette@latest add k7f2x9ab --yes`."}

## 2. Check it

1. Run the project's type check, and its linter if it has one.
2. Start the app in development if you can, and see that it loads without errors. If you can look at the page, the toolbar is at the bottom right.

## 3. Suggest where other sounds fit, and wait

\`<Sounds />\` sees that a button was pressed, but not whether a save worked. The app has to say that itself, in client code, right where the outcome is known:

\`\`\`ts
import { play } from "${packageName}";

play("success");
\`\`\`

The button still taps when it's pressed, and this follows once the outcome is known. If pressing something always means the same, like copying a link, \`data-sound="copy"\` on that button is better: it plays that instead of the tap, and needs no \`play\`.

These are the ones for outcomes:

${MOMENTS.map(([id, use]) => `- \`${id}\`: ${use}`).join("\n")}

Look through the code for a few moments that matter to the person using the app, like something saved, sent, failed or deleted. Leave out what happens all the time, like typing, and what has a \`play\` or \`data-sound\` already. An app where everything makes a sound gets tiring, so suggest six at most, and none if nothing fits.

**Don't add these yet.** List them, each with its file and line, what happens there and the sound you'd use. Ask which ones to add, then stop and wait for the answer. Add only the ones that are chosen.

## Limits

${LIMITS.map((line) => `- ${line}`).join("\n")}
- Don't add any other packages, or wrappers and handlers of your own for what \`<Sounds />\` already does.

After steps 1 and 2, say which files changed and how to hear it: start the app, open it and press a button. Then give the list from step 3.
`;
