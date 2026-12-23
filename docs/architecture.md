# Architecture

[Tonette](../README.md) / Architecture

- [Overview](#overview)
- [Routes](#routes)
- [The engine](#the-engine)
- [How a set is made](#how-a-set-is-made)
- [Installing](#installing)
- [What's saved](#whats-saved)
- [Project layout](#project-layout)

## Overview

Tonette is a site and an npm package. The sounds are edited and played in the browser. The server reads the design of other sites, and keeps the sounds people copy under a short code. There are no accounts.

<p align="center">
  <img src="images/architecture.png" alt="In the browser, the panel and examples change the store, the store feeds the engine, and the checker measures what the engine plays. On the server, /design reads another site for the store. /s saves the store's sounds when you copy them, for your project, which plays them with the package from npm." width="960">
</p>

## Routes

| Route              | What it does                                                                    |
| ------------------ | ------------------------------------------------------------------------------- |
| `/`                | The whole site                                                                  |
| `/changelog`       | What's new in each version, from `CHANGELOG.md`                                 |
| `/colophon`        | Who and what made it                                                            |
| `/design?url=`     | Returns a page's corners, timing, easing, spacing and lightness, as JSON        |
| `/s`               | Takes a design and gives its short code                                         |
| `/s/<code>`        | Opens the design on the site. Coding agents get the steps to install it instead |
| `/s/<code>/design` | The design itself, for the page and for `npx tonette add`                       |

## The engine

`src/lib/engine.ts` is the synthesizer, and `src/lib/motion.ts` makes the movement. The site and the package both use them as they are.

That puts a rule on them: every function they export needs its return type written out, or the package's build stops with an error.

## How a set is made

1. **Start** from the original sounds, a preset or a matched site. `match.ts` and `design.ts` give each sound the new character while keeping what makes it different.
2. **Tune it.** `tune` in `tune.ts` puts the notes on one scale, in the key of Tap, and the timing on one beat. The original sounds are the drafts in `sounds.ts` after this step.
3. **Move the set** with the five sliders. `applyMix` in `set.ts` moves each sound from where it is, within the limits in `limits.ts`.
4. **Apply the linked changes.** `applyLinks` in `family.ts` moves every sound by what was changed on one of them.
5. **Add what's different** about single sounds. `applyOwn` in `family.ts` applies each one's difference from the set, and then the settings it has detached.

Every change goes through `change()` in `store.ts`, with a label. That's what makes it possible to undo.

## Installing

`package/build.mjs` makes the npm package in `dist`. It has four parts:

| File         | What it is                                                                                      |
| ------------ | ----------------------------------------------------------------------------------------------- |
| `index.js`   | `<Sounds />`, `useMuted` and `play`, for React                                                  |
| `vanilla.js` | The same without React or the panel                                                             |
| `panel.js`   | The panel. `<Sounds />` loads it in development, and production drops it                        |
| `cli.js`     | `npx tonette`, which puts sounds in a project. It runs in Node and shares nothing with the rest |

The build also puts together the types, the licences of what's inside the panel, and `package.json`. It stops if the README misses a sound or the changelog misses the version.

People copy a sentence or a command with a short code in it, like `k7f2x9ab`. It's the start of the SHA-256 of their design (`short-code.ts`). So the page can show it at once, the same sounds have the same code, and the command can check that it got the right ones. The design is saved when they press **Copy**. If that fails, nothing is copied.

What's saved is the design in short (`code.ts`): what's different from one of nine sets, the originals as they were in 0.2.0 and each preset. Those are frozen in `code-sets.ts`, so a design keeps its sounds when the originals change. Most are under a thousand characters.

`package/cli.ts` finds the package manager and the layout, and `package/edit.ts` changes code as text, so nothing else in a file moves. A design comes from a stranger, so reading it only ever gives the 44 names and values their sliders can have. That's checked as it's saved, and again in the command.

`prompt.ts` writes the steps for a coding agent. `/s/<code>` gives them, and the package's README has the same ones. `toolbar/prompt.ts` writes the prompt from the toolbar, and they share the parts they have in common.

> [!IMPORTANT]
> A project's `sounds` file leaves out every setting that has its default, to stay short. So the `defaults` in `engine.ts` can never change, or sounds people already have would change with them. The original sounds can: the command puts all 44 in the file, so nobody depends on them without knowing.

## What's saved

On the server, only the designs people copied, each under `design:<code>` in a Redis database (`designs.ts`). It holds the settings of the sounds and nothing else: no names, no addresses, and not the site they were matched to. Designs aren't changed or removed. In development they're in memory, until the server restarts. Without a database the page says that changes can't be saved, and offers no links.

The rest is kept in the browser's `localStorage`:

| Key                 | What it holds                                                                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `ui-sounds`         | The preset or match, the five sliders, your linked changes, what differs or is detached, and whether you install with an agent or by yourself |
| `ui-sounds-history` | The last 100 steps, for undo and redo                                                                                                         |
| `tonette-tried`     | That the panel has been opened, so the "Try it out" note doesn't come back                                                                    |
| `tonette-muted`     | That the page is muted                                                                                                                        |

The first two keys use the name the project had at first, so what people saved then still loads. `saved.ts` also reads older versions of what's saved. From before the sounds were linked, the set gets its scale and beat, and every setting someone changed on a single sound keeps its value, detached.

## Project layout

```text
docs/                        these guides and their pictures
package/                     what's published on npm: its entries, README and build
toolbar/                     what listens to an app, and the panel in it
src/
  app/
    page.tsx                 the site
    icon.svg, favicon.ico    the logo in the tab, with apple-icon.png for phones
    opengraph-image.png      the picture when someone shares a link
    robots.ts, sitemap.ts    what search engines may read, and where it is
    changelog/, colophon/    the two pages of text
    design/route.ts          reads the design of a site
    s/                       saves designs, opens them and gives agents their steps
  components/                the panel, the sliders and the page's sections
    examples/                the live examples, a file per group
  lib/
    engine.ts                the synthesizer
    motion.ts                the movement that goes with a sound
    controls.ts              every setting: its group, range and words
    sounds.ts                the drafts, the original sounds and the presets
    examples.ts              the examples' titles and words
    store.ts                 the sounds being edited, and their history
    saved.ts                 what the browser keeps, and older versions of it
    set.ts                   the sliders for all sounds, and differences from the set
    family.ts                links the sounds, detaches settings and links them again
    tune.ts                  puts a set on one scale and one beat
    ranges.ts                the slider ranges that tuning needs
    match.ts                 gives every sound a preset's character
    limits.ts                how loud and long each sound can be
    check.ts                 finds problems in the set, and fixes them
    render.ts                draws the waveform and makes the WAV file
    design.ts                makes sounds from a design
    read-site.ts             fetches a site, safely
    read-design.ts           finds a design in a page, CSS or tokens
    read-page.ts             works out the CSS for a page's buttons
    css.ts                   reads CSS rules and their values
    code.ts, code-sets.ts    a design in short, and the sets it starts from
    short-code.ts            a design's name in links and commands
    designs.ts               where designs are kept, on the server
    rate-limit.ts            how often someone may save, open and read
    install.ts               what people copy, and saving their design first
    prompt.ts                the steps for coding agents, and the file with someone's sounds
    site.ts                  the name, the tab's title, the description, and the package's name and version
    site-url.ts              the site's address
```

---

Next: [Development](development.md)
