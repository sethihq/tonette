# Tonette

Interface sounds for the web, made by code. Add one line and your React app has them: a tap for a button, a lower note as a switch turns off, a slide as a menu opens.

- **44 sounds, no audio files.** Every one is made with the Web Audio API as it plays.
- **They play by themselves.** Buttons, switches, tabs, menus, dialogs and sliders need no handlers.
- **Tune them in your own app.** A toolbar on localhost changes them as you listen. Production builds leave it out.
- **No dependencies.** The sounds and what plays them add about 9 KB zipped to your app.

![A settings page with three switches. The Tonette panel floats at the bottom right, showing the Toggle sound that was just played.](https://raw.githubusercontent.com/maybepratikk/tonette/main/docs/images/toolbar.png)

## Install

Tell your coding agent:

> Install tonette and set it up in my app

Or run this in your app's folder:

```bash
npx tonette add
```

Either way it installs the package and adds `<Sounds />` to your layout, in Next.js and Vite apps with React 18 or later. The command shows you the change and asks first.

Want sounds of your own? Design them at [tonette.maybepratik.com](https://tonette.maybepratik.com). It gives you the same line with a short code for your design, like `npx tonette add k7f2x9ab`. Run it again with another code to update them. Once they're in your project, it needs nothing from the site.

`npx tonette remove` takes it all out. [Without React](#without-react) works too.

## By hand

Install it with `npm install tonette`, `pnpm add tonette`, `yarn add tonette` or `bun add tonette`. Then put `<Sounds />` in your layout, once:

```tsx
import { Sounds } from "tonette";

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        {children}
        <Sounds />
      </body>
    </html>
  );
}
```

This is a Next.js layout, where it needs no `"use client"`. With Vite, put it in your top component.

Now press something. For what can't be seen from outside, like whether a save worked, play a sound yourself:

```tsx
import { play } from "tonette";

async function onSave() {
  play((await save()) ? "success" : "failure");
}
```

## What plays by itself

| When you                           | It plays                                     |
| ---------------------------------- | -------------------------------------------- |
| Press a button or a menu item      | `tap`                                        |
| Turn a switch on or off            | `toggle`, lower for off                      |
| Tick a checkbox                    | `check`, lower when it's cleared             |
| Choose a radio, tab or option      | `select`                                     |
| Open or close a menu or a popover  | `open`, lower as it closes                   |
| Open or close a dialog or a drawer | `dialog`, lower as it closes                 |
| Open or close an accordion         | `expand`, lower as it closes                 |
| Move a slider                      | `tick`, higher towards the end               |
| Follow a link                      | Nothing, unless you ask: `<Sounds links />`  |
| Type in a field                    | Nothing, unless you ask: `<Sounds typing />` |

It goes by roles and states, like `role="switch"` and `aria-expanded`, so it works with any component library that sets them. One action plays one sound.

An element can have another sound, or none:

```tsx
<button data-sound="delete">Delete</button>
<button data-sound="none">Quiet</button>
```

## Change the sounds

In development there's a small button at the bottom right of your app. It opens a panel with presets, a few sliders for the whole set, and every setting of each sound. **Select** picks something in your app, to give it a sound of its own.

What you change stays in your browser until it's in your code. **Copy prompt** has everything a coding agent needs to put it there.

By hand, give `<Sounds />` the sounds that should differ:

```tsx
import { Sounds, type SoundSet } from "tonette";

const sounds = {
  tap: { pitch: 520, decay: 90 },
  // One of your own, for data-sound="tile" or play("tile").
  tile: { material: "wood", pitch: 380, decay: 60 },
} satisfies SoundSet;

<Sounds sounds={sounds} />;
```

What a sound leaves out has its default. The types describe every setting. Keep the object outside your component, so it isn't a new one on every render.

## Play

```ts
play("toggle", { transpose: -5 });
```

| Option      | Type      | What it does                                             |
| ----------- | --------- | -------------------------------------------------------- |
| `on`        | `Element` | Moves this element with the sound                        |
| `transpose` | `number`  | Moves the whole sound up or down, in semitones           |
| `gain`      | `number`  | Multiplies the volume: `0.5` is half, `1` is as designed |

It gives you a function that stops the sound, for one that repeats:

```ts
const stop = play("ring");
stop();
```

## Let people mute it

Not everyone wants sounds, so give them a way out. It's remembered in their browser:

```tsx
"use client";

import { useMuted } from "tonette";

export function MuteButton() {
  const [muted, setMuted] = useMuted();
  return (
    <button onClick={() => setMuted(!muted)}>
      {muted ? "Turn sounds on" : "Turn sounds off"}
    </button>
  );
}
```

`setMuted` also works on its own, outside a component.

## The 44 sounds

| For      | Names                                                                     |
| -------- | ------------------------------------------------------------------------- |
| Pressing | `tap` `toggle` `select` `tick` `step` `like` `rate` `delete` `shutter`    |
| Writing  | `type` `check` `digit` `unlock` `copy` `undo`                             |
| Moving   | `lift` `drop` `swipe` `add`                                               |
| Opening  | `open` `expand` `dialog`                                                  |
| Outcomes | `success` `failure` `warning` `info` `accept` `error` `achievement`       |
| Waiting  | `progress` `complete` `count` `alarm` `refresh` `record` `stop`           |
| People   | `notify` `send` `receive` `ring` `answer` `hangup` `connect` `disconnect` |

They share one scale and one beat, so any of them can follow another. `sounds` has the settings of each.

## Move with the sound

Each sound also has a movement, made from the same settings. `play("tap", { on: button })` does both. For the movement alone:

| Function                  | What it gives you                                                |
| ------------------------- | ---------------------------------------------------------------- |
| `animate(element, sound)` | Moves the element now, and returns its `Animation`               |
| `motion(sound)`           | The duration and keyframes, for an animation library             |
| `motionCss(name, sound)`  | The same movement as CSS: `@keyframes` and a class with the name |

They take settings, like `sounds.tap`. `animate` and `motionCss` respect reduced motion. With `motion`, check `prefers-reduced-motion` yourself.

## Without React

`tonette/vanilla` doesn't need React. It has no panel or components, and the rest is the same:

```ts
import { listen, play, setSounds } from "tonette/vanilla";

// Buttons, switches and the like sound by themselves from here on.
const stop = listen({ links: false, typing: false });

// Your own settings, if you have any.
setSounds({ tap: { pitch: 520, decay: 90 } });

play("success");
```

It also has `isMuted`, `setMuted`, `animate`, `motion`, `motionCss` and `sounds`.

In a React server component, read `sounds` or call `motionCss` from here too. What comes from `tonette` itself only works in the browser.

## For coding agents

If you were asked to install or set up Tonette, do this.

### 1.Run this

Run it in the folder of the app that renders the page:

```bash
npx tonette@latest add --yes
```

It installs `tonette` with the package manager the project uses and adds `<Sounds />` to the root layout. A project that has it already is only updated. If it says that something is left to add by hand, add exactly that. If it fails, say what it said, and don't write any sounds yourself.

There's no sounds file, as the package plays its own sounds. If you were given a link to a design, like `tonette.maybepratik.com/s/k7f2x9ab`, put its last part after `add`: `npx tonette@latest add k7f2x9ab --yes`.

### 2. Check it

1. Run the project's type check, and its linter if it has one.
2. Start the app in development if you can, and see that it loads without errors. If you can look at the page, the toolbar is at the bottom right.

### 3. Suggest where other sounds fit, and wait

`<Sounds />` sees that a button was pressed, but not whether a save worked. The app has to say that itself, in client code, right where the outcome is known:

```ts
import { play } from "tonette";

play("success");
```

The button still taps when it's pressed, and this follows once the outcome is known. If pressing something always means the same, like copying a link, `data-sound="copy"` on that button is better: it plays that instead of the tap, and needs no `play`.

These are the ones for outcomes:

- `success`: something went through: a save, a payment, a sign-up
- `complete`: something that took a while is done: an upload, an export
- `failure`: something broke or didn't go through
- `error`: a short no: a field that isn't right
- `warning`: something needs attention before it goes wrong
- `info`: a neutral message appears
- `notify`: a notification arrives by itself
- `send`: a message or a form is on its way
- `receive`: a message comes in
- `delete`: something is gone
- `undo`: a step back
- `copy`: something was copied
- `add`: something goes into a bag or a list
- `like`: a like or a favourite
- `achievement`: a rare moment worth celebrating

Look through the code for a few moments that matter to the person using the app, like something saved, sent, failed or deleted. Leave out what happens all the time, like typing, and what has a `play` or `data-sound` already. An app where everything makes a sound gets tiring, so suggest six at most, and none if nothing fits.

**Don't add these yet.** List them, each with its file and line, what happens there and the sound you'd use. Ask which ones to add, then stop and wait for the answer. Add only the ones that are chosen.

### Limits

- Change nothing else: no other behaviour, styles or text.
- Don't commit.
- Don't add any other packages, or wrappers and handlers of your own for what `<Sounds />` already does.

After steps 1 and 2, say which files changed and how to hear it: start the app, open it and press a button. Then give the list from step 3.

## In production

The sounds stay and the panel goes. It loads behind a check of `process.env.NODE_ENV`, which Next.js, Vite and other bundlers fill in, so your production build drops it.

## Browsers

Recent versions of Chrome, Edge, Firefox and Safari. It has been tested in Chrome so far.

Browsers block audio until someone presses something on the page. Until then, `play` does nothing.

## Known limits

- A `div` that only has a click handler is silent until you give it a `data-sound`. Make it a `button` if you can, so it works with a keyboard too.
- A dialog that takes a while to open may play `tap` first.
- The first sound after a page loads can be a little late.
- While a native `<dialog>` is open as a modal, the panel can't be used.
- The package has only ES modules.

## Licence

[MIT](https://github.com/maybepratikk/tonette/blob/main/LICENSE). [What's new](https://github.com/maybepratikk/tonette/blob/main/CHANGELOG.md) in each version.
