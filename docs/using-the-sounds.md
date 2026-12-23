# Using the sounds

[Tonette](../README.md) / Using the sounds

- [Install](#install)
- [Play a sound](#play-a-sound)
- [Options](#options)
- [Move with the sound](#move-with-the-sound)
- [Change a sound in code](#change-a-sound-in-code)
- [Update your sounds](#update-your-sounds)
- [Without React](#without-react)
- [Take one as audio](#take-one-as-audio)
- [Good to know](#good-to-know)

## Install

Design your sounds on [the site](https://tonette.maybepratik.com), then go to **Install** and choose who sets them up.

### With your coding agent

Choose **Agent**, press **Copy** and paste it to your agent in your own project:

> Install tonette and set it up in my app with tonette.maybepratik.com/s/k7f2x9ab

It's one sentence, however much you changed. Without changes there's no link in it, and you get the sounds the package comes with. The link gives your agent the steps:

1. It runs [the command](#by-yourself), which gets your design as a file. It never types out the values itself.
2. It checks that your app still builds and loads.
3. It lists a few places where sounds like success, error or send would fit, and waits. Only the ones you choose are added.

The same steps are in the package's README, for an agent that can't open links.

### By yourself

Choose **Manual**, press **Copy** and run it in the folder of your app:

```bash
npx tonette add k7f2x9ab
```

It shows what it will do and asks first:

- **Installs `tonette`** with npm, pnpm, Yarn or Bun, whichever your project's lockfile belongs to.
- **Saves your sounds** in `sounds.ts` next to your layout, or `sounds.js` without TypeScript. If you have a file of that name already, it makes `tonette-sounds.ts`.
- **Adds `<Sounds />` once** to your layout: `app/layout` or `pages/_app` in Next.js, and the file that renders `<App />` with Vite. It leaves a layout it doesn't recognise alone, and gives you the lines to add.

| Command      | What it does                                               |
| ------------ | ---------------------------------------------------------- |
| `add <code>` | Adds the sounds you designed, or updates the ones you have |
| `add`        | Adds the package with the sounds it comes with             |
| `remove`     | Takes out `<Sounds />`, your sounds file and the package   |
| `--yes`      | Goes ahead without asking, for scripts and coding agents   |

### Your design's code

Copying saves your design on the site under a short code, which is made from the sounds. The same sounds always have the same code, and a code never gets other sounds. Designs don't expire.

Only the settings of the sounds are saved. Not your name, and not the site you matched them to. Anyone with the code can open the design, so its link also works to share one.

The command only takes known names and values within the sliders' ranges from what it gets, and never runs any of it. After that your app has all it needs, and nothing in it asks the site for anything.

### Without the command

Install the package:

```bash
npm install tonette
pnpm add tonette
yarn add tonette
bun add tonette
```

Then add one line to your layout:

```tsx
import { Sounds } from "tonette";

<Sounds />;
```

It needs React 18 or later. Buttons, switches, menus and more now [sound by themselves](toolbar.md#what-sounds-by-itself), and a [toolbar](toolbar.md) shows on localhost. To play a design of yours, let the command make its file, and pass it in as `<Sounds sounds={sounds} />`.

That file holds all 44 sounds, also the ones you didn't change. So they stay as you designed them, even if a later version of the package has other ones.

## Play a sound

```ts
import { play } from "tonette";

play("success");
```

The names are typed, so your editor suggests them. [The sounds](sounds.md) lists all 44.

`play` returns a function that stops the sound early, which suits one that repeats:

```ts
const stop = play("ring");

// When the call is answered:
stop();
play("answer");
```

## Options

```ts
play("tap", { transpose: -5, gain: 0.5 });
```

| Option      | Type      | What it does                                             |
| ----------- | --------- | -------------------------------------------------------- |
| `on`        | `Element` | Moves this element with the sound                        |
| `transpose` | `number`  | Moves the whole sound up or down, in semitones           |
| `gain`      | `number`  | Multiplies the volume: `0.5` is half, `1` is as designed |

Playing a sound a little lower is an easy way to say "off", "closed" or "back". On the site it's `transpose: -5` for most sounds, and `-7` where that keeps it on [the scale](designing-a-sound.md#one-scale-and-one-beat):

```ts
function onToggle(isOn: boolean) {
  play("toggle", isOn ? undefined : { transpose: -5 });
}
```

## Move with the sound

Every sound comes with a movement made from the same settings. A longer fade settles more slowly, a rising note lifts, and each extra note is another beat.

```tsx
<button onClick={(e) => play("tap", { on: e.currentTarget })}>Save</button>
```

The movement is also there without the sound:

| Function                  | What it gives you                                                |
| ------------------------- | ---------------------------------------------------------------- |
| `animate(element, sound)` | Moves the element now, and returns its `Animation`               |
| `motion(sound)`           | The duration and keyframes, for an animation library             |
| `motionCss(name, sound)`  | The same movement as CSS: `@keyframes` and a class with the name |

```ts
import { animate, motionCss, sounds } from "tonette";

const badge = document.querySelector(".badge");
if (badge) animate(badge, sounds.notify);

const css = motionCss("notify", sounds.notify);
```

All of them respect reduced motion except `motion`, which only hands you numbers. If you use it, check `prefers-reduced-motion` yourself.

## Change a sound in code

`sounds` holds the settings of every sound, and `play` takes settings as well as a name:

```ts
import { play, sounds, type Sound } from "tonette";

const softTap: Partial<Sound> = { ...sounds.tap, volume: 0.3, click: 0 };

play(softTap);
```

Anything you leave out uses its default. [Designing a sound](designing-a-sound.md#every-setting) has all the settings, with their ranges and defaults.

## Update your sounds

Change a sound on the site, copy again, and run the command or paste it to your agent. It replaces the sounds you already have, and leaves your layout alone. Sounds you added under names of your own stay. If you changed the file in your project since, it says which sounds it would replace and asks first.

You can also change them in your app, with [the panel](toolbar.md#keep-your-changes). The site doesn't know about those changes, so the last one you put in your code is the one that counts.

## Without React

`tonette/vanilla` has everything but the panel, `<Sounds />` and `useMuted`, and it doesn't need React:

```ts
import { listen, setSounds } from "tonette/vanilla";
import { sounds } from "./sounds";

setSounds(sounds);
listen();
```

Run it once in the browser, as the page loads. `listen` is what makes buttons, switches and menus sound by themselves. It takes `links` and `typing`, like `<Sounds />` does, and gives you a function that stops it. Leave it out if you only want `play`.

It also has `play`, `isMuted`, `setMuted`, `animate`, `motion`, `motionCss` and `sounds`.

In a React server component, read `sounds` or call `motionCss` from here as well. What comes from `tonette` itself only works in the browser.

## Take one as audio

**WAV** in the panel on the site saves the sound you have open, for video, prototypes and native apps.

## Good to know

- **The first sound needs an action.** Browsers block audio until someone clicks, taps or presses a key. Until then, `play` does nothing.
- **It runs in the browser.** Importing the package on a server is fine, but call `play` and `animate` from events or effects.
- **It's small.** The sounds and what plays them add about 9 KB zipped to your app, and the package has no dependencies.

---

Next: [Designing a sound](designing-a-sound.md)
