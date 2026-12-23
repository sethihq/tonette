# Changelog

What's new in the `tonette` package on npm. Before 1.0, a new middle number can change how something works or sounds, and a new last number doesn't.

<!-- The site's changelog page is made from this. A version is `## 1.2.3 - 2026-12-31`, with a line about it if it's a big one, then lists under Added, Improved, Fixed and Removed, in that order. Without a date it isn't out yet, and the site leaves it out. -->

## 0.2.0 - 2026-12-23

Your sounds now go from the site to your project with one sentence to your coding agent, or one command.

### Added

- `npx tonette add` installs the package and adds `<Sounds />` to your layout. It shows you the change and asks first.
- `npx tonette add k7f2x9ab` also saves the sounds you designed. The site gives you the code, which always stands for the same sounds.
- The README has steps for coding agents: how to set it up, what to check and where to suggest other sounds.
- Run it again with a new code to update your sounds. Ones you added yourself stay.
- `npx tonette remove` takes it all out again.

### Improved

- The package's page on npm links to the site.

## 0.1.0 - 2026-12-23

The first version.

### Added

- `<Sounds />` gives a React app its sounds: buttons, switches, checkboxes, tabs, menus, dialogs, accordions and sliders.
- 44 sounds, made by code as they play. There are no audio files.
- A panel on localhost to change the sounds in your own app. Production builds leave it out.
- `play` for what an app has to say itself, and `data-sound` to give an element its sound.
- `setMuted` and `useMuted`, so people can turn the sounds off.
- `animate`, `motion` and `motionCss` for movement that goes with a sound.
- `tonette/vanilla` for projects without React.
