import { site } from "@/lib/site";
import { siteUrl } from "@/lib/site-url";

const url = new URL("/", siteUrl).href;

// Only what the page itself says too. Search engines distrust anything else.
const data = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${url}#website`,
      name: site.name,
      url,
      description: site.description,
      inLanguage: "en",
    },
    {
      "@type": "WebApplication",
      "@id": `${url}#app`,
      name: site.name,
      url,
      description: site.description,
      image: new URL("/opengraph-image.png", siteUrl).href,
      applicationCategory: "DesignApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript and Web Audio",
      offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
      featureList: [
        "44 UI sound effects for buttons, switches, typing, menus, alerts and more",
        "Eight presets, and sliders for pitch, length, loudness, brightness and room",
        "Sounds matched to a website from its link",
        "A checker for sounds that are too loud, too long or too alike",
        "One line for a coding agent, or one command, to add the sounds to a project, and WAV files to download",
        "A toolbar on localhost to keep tuning the sounds in your own app",
      ],
    },
  ],
};

/** Tells search and answer engines what this is, in schema.org's words. */
export function StructuredData() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
