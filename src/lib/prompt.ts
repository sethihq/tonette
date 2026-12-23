import type { Sound } from "./engine";
import { addCommand } from "./install";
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

/** Puts a whole set in someone's project, or updates the one that's there. */
export function installPrompt(sounds: Record<SoundId, Sound>) {
  return `# Add my interface sounds to this project

I designed a set of interface sounds. Add them to this project with the npm package \`${packageName}\`. Every sound is made by code as it plays, so there are no audio files.

The package has a React component, \`<Sounds />\`, that goes in the root layout once. Buttons, switches, checkboxes, tabs, menus, dialogs, accordions and sliders then sound by themselves, with no handlers. In development it also shows a small panel for changing the sounds in the app. Production builds leave that out.

The project may have it from an earlier time. Then this updates it.

## 1. Run this

Run it in the folder of the app that renders the page. The code at the end holds my whole design, so copy it exactly.

\`\`\`bash
${addCommand("npm", sounds)} --yes
\`\`\`

It installs \`${packageName}\` with the package manager the project uses, saves my sounds in a file and adds \`<Sounds />\` to the root layout. If it says that something is left to add by hand, add exactly that. If it can't run here, don't write the sounds yourself: tell me what it said.

Don't change the values in the sounds file.

## 2. Check it

1. Run the project's type check, and its linter if it has one.
2. Start the app in development if you can, and see that it loads without errors. If you can look at the page, the panel is at the bottom right.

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

**Don't add these yet.** List them for me, each with its file and line, what happens there and the sound you'd use. Ask which ones I want, then stop and wait for my answer. Connect only the ones I choose.

## Limits

${LIMITS.map((line) => `- ${line}`).join("\n")}
- Don't add any other packages, or wrappers and handlers of your own for what \`<Sounds />\` already does.

When you're done with steps 1 to 4, tell me which files you changed and how to hear it: start the app, open it and press a button. Then give me the list from step 5.
`;
}
