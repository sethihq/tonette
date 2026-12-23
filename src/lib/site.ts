export const site = {
  name: "Tonette",
  /** The browser tab and search results. The words people search for are in it. */
  title: "Tonette: UI sound effects for websites and apps",
  /** Under 160 characters, or search results cut it off. */
  description:
    "Design UI sound effects in your browser. Shape 44 sounds for buttons, switches, alerts and typing, then add them to your app. No audio files needed.",
};

/** Where the site is, for the links to designs and what `npx tonette` reads. */
export const host = "tonette.maybepratik.com";

export const author = { name: "Pratik", href: "https://maybepratik.com" };

/** Under the contents, or at the end of the page where those don't show. */
export const links = [
  { label: "GitHub", href: "https://github.com/maybepratikk" },
  { label: "Twitter", href: "https://x.com/maybepratik" },
];

/**
 * Where people can support this, such as a Buy Me a Coffee or GitHub Sponsors
 * page: "https://…". While it's empty there's no link anywhere.
 */
export const supportUrl: string = "";

/** The guide to installing by hand, and to everything else. */
export const guideUrl =
  "https://github.com/maybepratikk/tonette/blob/main/docs/using-the-sounds.md";

/** What people install, and import the sounds from. */
export const packageName = "tonette";
/** The version `pnpm build:package` makes. CHANGELOG.md says what's in it. */
export const packageVersion = "0.2.0";
