// `pnpm test:package`: what `npx tonette` does to code it hasn't seen, and the
// codes it reads. Needs `pnpm build:package` first, as it runs that command.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const cli = join(root, "dist/cli.js");
const { version } = JSON.parse(readFileSync(join(root, "dist/package.json")));
const temporary = mkdtempSync(join(tmpdir(), "tonette-"));
after(() => rmSync(temporary, { recursive: true, force: true }));

const load = async (contents) => {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: root, loader: "ts" },
    absWorkingDir: root,
    bundle: true,
    format: "esm",
    write: false,
  });
  return import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString("base64")}`
  );
};
const { toCode, fromCode, originals, sets, controls, toValue, applyMix, flat } =
  await load(`
    export { toCode, fromCode } from "@/lib/code";
    export { controls, toValue } from "@/lib/controls";
    export { originals } from "@/lib/sounds";
    export { applyMix, flat, setFrom } from "@/lib/set";
    import { originals, presets } from "@/lib/sounds";
    import { setFrom } from "@/lib/set";
    export const sets = [originals, ...presets.map(({ sound }) => setFrom(sound))];
  `);

const TS = { "tsconfig.json": "{}" };
const NEXT = { next: "16", react: "19" };
const VITE = { vite: "7", react: "19" };

let count = 0;
/** A project with these files, that has the package already. */
function project(files, dependencies) {
  const folder = join(temporary, String(count++));
  const all = {
    "package.json": JSON.stringify({
      dependencies: { tonette: version, ...dependencies },
    }),
    "node_modules/tonette/package.json": JSON.stringify({ version }),
    ...files,
  };
  for (const [name, text] of Object.entries(all)) {
    mkdirSync(dirname(join(folder, name)), { recursive: true });
    writeFileSync(join(folder, name), text);
  }
  return {
    run: (...args) => {
      const { status, stdout, stderr } = spawnSync(
        process.execPath,
        [cli, ...args],
        { cwd: folder, encoding: "utf8", input: "" },
      );
      return { status, said: stdout + stderr };
    },
    read: (name) => readFileSync(join(folder, name), "utf8"),
    write: (name, text) => writeFileSync(join(folder, name), text),
    has: (name) => existsSync(join(folder, name)),
  };
}

const layout = (body) => `import "./globals.css";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
${body}
    </html>
  );
}
`;
const bell = toCode(sets[5]);
const glass = toCode(sets[2]);

test("a code gives back exactly the sounds it was made from", () => {
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const keys = [...controls.keys()];
  const ids = Object.keys(originals);
  for (const set of sets) {
    assert.deepEqual(fromCode(toCode(set)), set);
    assert.ok(toCode(set).length < 8);
    for (let i = 0; i < 12; i++) {
      const by = () => Math.round(random() * 200 - 100) / 100;
      const sounds = applyMix(set, {
        ...flat,
        pitch: Math.round(random() * 24) - 12,
        length: by(),
        loudness: by(),
        brightness: by(),
        room: by(),
      });
      const next = { ...sounds };
      for (let j = 0; j < i * 20; j++) {
        const control = controls.get(keys[Math.floor(random() * keys.length)]);
        const id = ids[Math.floor(random() * ids.length)];
        const value =
          control.kind === "choice"
            ? control.options[Math.floor(random() * control.options.length)]
                .value
            : toValue(control, random());
        next[id] = { ...next[id], [control.key]: value };
      }
      const code = toCode(next);
      assert.match(code, /^1[\w-]+$/);
      assert.deepEqual(fromCode(code), next);
    }
  }
});

test("codes that are out there keep their sounds", () => {
  const { tap, success } = fromCode("1_CAE");
  assert.equal(tap.pitch, 430);
  assert.equal(success.notes, 3);
});

test("a code that isn't whole, or isn't one, changes nothing", () => {
  for (const code of [glass.slice(0, -1), `${bell}A`, "nope", "1;ls", "2abc"]) {
    const app = project(
      { "app/layout.js": layout("<body>{children}</body>") },
      NEXT,
    );
    const { status, said } = app.run("add", code, "--yes");
    assert.equal(status, 1, said);
    assert.ok(!app.has("app/sounds.js"));
  }
});

test("the App Router's layout, on one line and on several", () => {
  const app = project(
    { ...TS, "app/layout.tsx": layout("      <body>{children}</body>") },
    NEXT,
  );
  assert.equal(app.run("add", bell, "--yes").status, 0);
  assert.equal(
    app.read("app/layout.tsx"),
    layout(
      "      <body>\n        {children}\n        <Sounds sounds={sounds} />\n      </body>",
    ).replace(
      '"./globals.css";',
      '"./globals.css";\nimport { Sounds } from "tonette";\nimport { sounds } from "./sounds";',
    ),
  );
  const several = project(
    {
      "src/app/layout.jsx": layout(
        "      <body className={font}>\n        {/* </body> */}\n        <Providers>{children}</Providers>\n      </body>",
      ),
    },
    NEXT,
  );
  several.run("add", bell, "--yes");
  assert.match(
    several.read("src/app/layout.jsx"),
    /<\/Providers>\n {8}<Sounds sounds=\{sounds\} \/>\n {6}<\/body>/,
  );
  assert.doesNotMatch(several.read("src/app/sounds.js"), /SoundSet/);
});

test("the Pages Router, with the sounds outside of pages", () => {
  const app = project(
    {
      "pages/_app.js":
        "import '@/styles/globals.css'\n\nexport default function App({ Component, pageProps }) {\n  return <Component {...pageProps} />\n}\n",
    },
    NEXT,
  );
  app.run("add", bell, "--yes");
  assert.equal(
    app.read("pages/_app.js"),
    "import '@/styles/globals.css'\nimport { Sounds } from 'tonette'\nimport { sounds } from '../sounds'\n\nexport default function App({ Component, pageProps }) {\n  return (\n    <>\n      <Component {...pageProps} />\n      <Sounds sounds={sounds} />\n    </>\n  )\n}\n",
  );
  assert.ok(app.has("sounds.js") && !app.has("pages/sounds.js"));
});

const main = (inside) =>
  `import { createRoot } from "react-dom/client";\nimport App from "./App";\n\ncreateRoot(document.getElementById("root")).render(${inside});\n`;
const page = {
  "index.html": '<script type="module" src="/src/main.jsx"></script>',
};

test("Vite, with and without something around the app", () => {
  for (const [inside, expected] of [
    [
      "\n  <StrictMode>\n    <App />\n  </StrictMode>,\n",
      "\n  <StrictMode>\n    <App />\n    <Sounds sounds={sounds} />\n  </StrictMode>,\n",
    ],
    [
      "<App />",
      "\n  <>\n    <App />\n    <Sounds sounds={sounds} />\n  </>,\n",
    ],
  ]) {
    const app = project({ ...page, "src/main.jsx": main(inside) }, VITE);
    app.run("add", bell, "--yes");
    assert.ok(app.read("src/main.jsx").includes(`render(${expected})`));
  }
});

test("an unusual layout is left alone, with the lines to add", () => {
  for (const body of [
    "<Shell>{children}</Shell>",
    "{dark ? <body>{children}</body> : <body>{children}</body>}",
    "<body>{sounds}</body>",
  ]) {
    const app = project({ "app/layout.js": layout(body) }, NEXT);
    const { status, said } = app.run("add", bell, "--yes");
    assert.equal(status, 0);
    assert.equal(app.read("app/layout.js"), layout(body));
    assert.match(said, /<Sounds sounds=\{sounds\} \/>/);
    assert.ok(app.has("app/sounds.js"));
  }
});

test("running it again updates the sounds, and adds nothing twice", () => {
  const app = project(
    { ...TS, "app/layout.tsx": layout("<body>{children}</body>") },
    NEXT,
  );
  app.run("add", bell, "--yes");
  const before = app.read("app/layout.tsx");
  assert.match(app.run("add", bell).said, /already has exactly these/);
  assert.equal(app.run("add", glass, "--yes").status, 0);
  assert.equal(app.read("app/layout.tsx"), before);
  assert.match(app.read("app/sounds.ts"), /material: "glass"/);
  assert.doesNotMatch(app.read("app/sounds.ts"), /material: "metal"/);
  assert.match(app.run("add").said, /as they were/);
});

test("changes made in the project are asked about, and own sounds are kept", () => {
  const app = project(
    { ...TS, "app/layout.tsx": layout("<body>{children}</body>") },
    NEXT,
  );
  app.run("add", bell, "--yes");
  app.write(
    "app/sounds.ts",
    app
      .read("app/sounds.ts")
      .replace("pitch: 620", "pitch: 333")
      .replace(
        /\n\} satisfies/,
        '\n  tile: { pitch: 500 },\n  "a-b": { wave: "pulse" },\n} satisfies',
      ),
  );
  const { status, said } = app.run("add", bell);
  assert.equal(status, 1);
  assert.match(said, /was changed in this project.*replaces tap in it/);
  assert.match(app.read("app/sounds.ts"), /pitch: 333/);
  assert.equal(app.run("add", bell, "--yes").status, 0);
  const now = app.read("app/sounds.ts");
  assert.match(now, /pitch: 620/);
  assert.match(now, /tile: \{\n {4}pitch: 500,\n {2}\}/);
  assert.match(now, /"a-b": \{/);
});

test("a file with code in it is never run or replaced", () => {
  const app = project(
    { ...TS, "app/layout.tsx": layout("<body>{children}</body>") },
    NEXT,
  );
  app.run("add", bell, "--yes");
  const own = `export const sounds = { tap: { pitch: process.exit(3) } };\n`;
  app.write("app/sounds.ts", own);
  assert.equal(app.run("add", glass, "--yes").status, 1);
  assert.equal(app.read("app/sounds.ts"), own);
});

test("<Sounds /> that's there already is given the sounds", () => {
  const app = project(
    {
      ...TS,
      "app/layout.tsx": `import { Sounds } from "tonette";\n${layout("<body>{children}<Sounds typing /></body>")}`,
    },
    NEXT,
  );
  app.run("add", bell, "--yes");
  assert.match(
    app.read("app/layout.tsx"),
    /<Sounds sounds=\{sounds\} typing \/>/,
  );
  assert.match(app.read("app/layout.tsx"), /from "\.\/sounds"/);
});

test("a file of theirs called sounds isn't touched", () => {
  const app = project(
    {
      ...TS,
      "app/layout.tsx": layout("<body>{children}</body>"),
      "app/sounds.ts": "export const files = [];\n",
    },
    NEXT,
  );
  app.run("add", bell, "--yes");
  assert.equal(app.read("app/sounds.ts"), "export const files = [];\n");
  assert.match(app.read("app/layout.tsx"), /from "\.\/tonette-sounds"/);
});

test("without --yes it asks, and does nothing if nobody can answer", () => {
  const app = project(
    { "app/layout.js": layout("<body>{children}</body>") },
    NEXT,
  );
  assert.equal(app.run("add", bell).status, 1);
  assert.equal(app.read("app/layout.js"), layout("<body>{children}</body>"));
  assert.ok(!app.has("app/sounds.js"));
});

test("remove takes out what add put in, and keeps what's still used", () => {
  const files = {
    ...TS,
    "app/layout.tsx": layout("      <body>\n        {children}\n      </body>"),
    "app/page.tsx": 'import { play } from "tonette";\nplay("tap");\n',
  };
  const app = project(files, NEXT);
  app.run("add", bell, "--yes");
  const { status, said } = app.run("remove", "--yes");
  assert.equal(status, 0, said);
  assert.equal(app.read("app/layout.tsx"), files["app/layout.tsx"]);
  assert.ok(!app.has("app/sounds.ts"));
  assert.match(said, /still installed, as app\/page\.tsx uses it/);
});

test("the sounds aren't saved twice before the layout has them", () => {
  const app = project({ "app/layout.js": layout("<Shell />") }, NEXT);
  app.run("add", bell, "--yes");
  app.run("add", glass, "--yes");
  assert.match(app.read("app/sounds.js"), /material: "glass"/);
  assert.ok(!app.has("app/tonette-sounds.js"));
});

test("without React it saves the sounds, and says how to play them", () => {
  const app = project({ "src/main.js": "" }, { vite: "7" });
  const { status, said } = app.run("add", bell, "--yes");
  assert.equal(status, 0, said);
  assert.match(said, /tonette\/vanilla.*from "\.\/sounds"/s);
  assert.ok(app.has("src/sounds.js"));
});

test("what it can't do, it says", () => {
  assert.match(project({}, {}).run("add").said, /React app/);
  assert.match(project({}, {}).run("dance").said, /no such command/);
});
