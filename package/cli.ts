#!/usr/bin/env node
// `npx tonette add <code>`: puts someone's sounds in their project. It gets the
// design with that code from the site, which is a stranger's as far as this
// knows: it only ever becomes known names and numbers in a range
// (src/lib/code.ts), and is never run, shown or passed on.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fromCode, isCoded } from "@/lib/code";
import type { CodedSounds } from "@/lib/code";
import { defaults, type Sound } from "@/lib/engine";
import { soundsFile } from "@/lib/prompt";
import { isShortCode, shortCode } from "@/lib/short-code";
import { guideUrl, host, packageName, packageVersion } from "@/lib/site";
import { soundsCode } from "@/lib/sounds-code";
import {
  addAfter,
  addImports,
  addToBody,
  difference,
  importOf,
  readObject,
  removeImport,
  removeTag,
  tagsOf,
  blankOut,
  uses,
} from "./edit";

const SITE = `https://${host}`;

const HELP = `${packageName} ${packageVersion}

  npx ${packageName} add <code>   Adds your sounds, or updates them
  npx ${packageName} add          Adds ${packageName} with its own sounds
  npx ${packageName} remove       Takes it all out again

  --yes                    Doesn't ask anything

Design your sounds and get their code at ${SITE}`;

/** Something people can do something about. */
class Stop extends Error {}

const colours = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code: number) => (text: string) =>
  colours ? `\x1b[${code}m${text}\x1b[0m` : text;
const [bold, faint, green, red] = [1, 2, 32, 31].map(paint);

const root = process.cwd();
const show = (file: string) => relative(root, file) || basename(file);
const read = (file: string) => readFileSync(file, "utf8");
const json = (file: string) => {
  try {
    return JSON.parse(read(file).replace(/^\uFEFF/, "")) as Record<
      string,
      never
    >;
  } catch {
    return null;
  }
};
const list = (words: string[]) =>
  words.length > 4
    ? `${words.slice(0, 3).join(", ")} and ${words.length - 3} more`
    : words.join(words.length === 2 ? " and " : ", ");

// The project

const EXTENSIONS = ["tsx", "jsx", "ts", "js"];
const find = (...names: string[]) =>
  names
    .flatMap((name) => EXTENSIONS.map((extension) => `${name}.${extension}`))
    .map((name) => join(root, name))
    .find((file) => existsSync(file));

type Packages = Record<string, string> | undefined;

function dependencies() {
  const project = json(join(root, "package.json"));
  if (!project)
    throw new Stop(
      "There's no package.json here. Run this in your app's folder.",
    );
  const { dependencies, devDependencies } = project as unknown as Record<
    string,
    Packages
  >;
  return { ...devDependencies, ...dependencies };
}

const MANAGERS = {
  pnpm: ["pnpm-lock.yaml"],
  yarn: ["yarn.lock"],
  bun: ["bun.lock", "bun.lockb"],
  npm: ["package-lock.json", "npm-shrinkwrap.json"],
};
type Manager = keyof typeof MANAGERS;
const managers = Object.keys(MANAGERS) as Manager[];

/** By the nearest lockfile, up to the repository's own folder. */
function managerOf(): Manager {
  for (let folder = root; ; folder = dirname(folder)) {
    const has = (file: string) => existsSync(join(folder, file));
    const found = managers.find((name) => MANAGERS[name].some(has));
    if (found) return found;
    const named = (
      json(join(folder, "package.json")) as { packageManager?: unknown } | null
    )?.packageManager;
    const [name] = typeof named === "string" ? named.split("@") : [];
    if (managers.includes(name as Manager)) return name as Manager;
    if (has(".git") || folder === dirname(folder)) break;
  }
  const running = process.env.npm_config_user_agent?.split("/")[0];
  return managers.includes(running as Manager) ? (running as Manager) : "npm";
}

function run(manager: Manager, action: "add" | "remove") {
  const verbs = {
    npm: { add: "install", remove: "uninstall" },
    pnpm: { add: "add", remove: "remove" },
    yarn: { add: "add", remove: "remove" },
    bun: { add: "add", remove: "remove" },
  };
  const what =
    action === "add" ? `${packageName}@${packageVersion}` : packageName;
  const args = [verbs[manager][action], what];
  // It asks to be sure at the top of a workspace, where this app then is.
  if (manager === "pnpm" && existsSync(join(root, "pnpm-workspace.yaml")))
    args.push("-w");
  console.log(faint(`\n$ ${manager} ${args.join(" ")}`));
  const { status, error } = spawnSync(manager, args, {
    cwd: root,
    stdio: "inherit",
    // On Windows they're scripts, which only a shell starts.
    shell: process.platform === "win32",
  });
  if (error || status !== 0)
    throw new Stop(
      `${manager} couldn't ${action} ${packageName}${error ? `: ${error.message}` : ""}. Your files are as they were.`,
    );
}

const older = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split(/[.-]/).slice(0, 3).map(Number));
  const i = x.findIndex((part, i) => part !== y[i]);
  return i >= 0 && x[i] < y[i];
};
const installed = () =>
  (
    json(join(root, "node_modules", packageName, "package.json")) as {
      version?: string;
    } | null
  )?.version;

/** The project's own code, and not what it builds or installs. */
function sources() {
  const files: string[] = [];
  const skip = /^(\..*|node_modules|dist|build|out|public|coverage)$/;
  const walk = (folder: string, depth: number) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (files.length > 20000 || skip.test(entry.name)) continue;
      const path = join(folder, entry.name);
      if (entry.isDirectory() && depth < 12) walk(path, depth + 1);
      else if (entry.isFile() && /\.[jt]sx?$/.test(entry.name))
        files.push(path);
    }
  };
  walk(root, 0);
  return files;
}

/** Where `<Sounds />` is, for a project that has it. */
function rendered(files: string[]) {
  return files.filter((file) => {
    const code = read(file);
    const from = code.includes(packageName) && importOf(code, "Sounds");
    return (
      from &&
      from.from === packageName &&
      tagsOf(blankOut(code), "Sounds").length
    );
  });
}

interface Place {
  file: string;
  add: (code: string, element: string) => string | null;
}

/** Where it goes in a project that doesn't have it yet. */
function placeOf(packages: Record<string, string>): Place | null {
  if (packages.next) {
    const layout = find("src/app/layout", "app/layout");
    if (layout) return { file: layout, add: addToBody };
    const app = find("src/pages/_app", "pages/_app");
    if (app)
      return {
        file: app,
        add: (code, element) => addAfter(code, "Component", element),
      };
    return null;
  }
  if (packages.vite) {
    const page = join(root, "index.html");
    const [, entry] =
      (existsSync(page) &&
        read(page).match(/<script[^>]*\bsrc=["']\/?([^"']+\.[jt]sx?)["']/)) ||
      [];
    const file = entry && join(root, entry);
    if (file && existsSync(file))
      return { file, add: (code, element) => addAfter(code, "App", element) };
  }
  return null;
}

/** Whether changed code still reads as code, if the project can tell. */
async function isSound(file: string, before: string, after: string) {
  try {
    const path = createRequire(join(root, "package.json")).resolve(
      "typescript",
    );
    const { default: ts } = await import(path);
    const problems = (code: string) =>
      ts.transpileModule(code, {
        fileName: file,
        reportDiagnostics: true,
        compilerOptions: { jsx: ts.JsxEmit.Preserve },
      }).diagnostics.length;
    return problems(after) <= problems(before);
  } catch {
    return true;
  }
}

// The sounds

/** The most a design can be, so nothing endless is read. */
const MOST = 20_000;

/** The sounds saved on the site under a code, or a link that ends in one. */
async function designOf(text: string): Promise<CodedSounds> {
  const again = `Copy it again at ${SITE}. Nothing was changed.`;
  const [, address, code] =
    text.match(/^(?:(?:https?:\/\/)?([^/\s]+)\/s\/)?([^/\s]+)\/?$/) ?? [];
  if (!code || !isShortCode(code))
    throw new Stop(`That isn't a code from Tonette. ${again}`);
  // Only from the site, or from one that's being worked on here.
  const isHere = /^(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(address ?? "");
  if (address && address !== host && !isHere)
    throw new Stop(`Designs are only at ${SITE}. Nothing was changed.`);
  const from = isHere ? `http://${address}` : SITE;

  let status: number;
  let design: string;
  try {
    const response = await fetch(`${from}/s/${code}/design`, {
      redirect: "error",
      signal: AbortSignal.timeout(20_000),
    });
    ({ status } = response);
    design = "";
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    while (reader && design.length <= MOST) {
      const { done, value } = await reader.read();
      if (done) break;
      design += decoder.decode(value, { stream: true });
    }
    if (design.length > MOST) await reader?.cancel();
  } catch {
    throw new Stop(
      `${from} can't be reached, so your sounds can't be fetched. Check the connection and run this again. Nothing was changed.`,
    );
  }
  if (status === 404)
    throw new Stop(`There's no design with the code ${code}. ${again}`);
  if (status !== 200)
    throw new Stop(
      `${from} can't give the design right now (${status}). Run this again in a minute. Nothing was changed.`,
    );
  // The code is made from the design, so another one can't pass for it.
  if (shortCode(design) !== code)
    throw new Stop(
      `What ${from} gave isn't the design with that code. Nothing was changed.`,
    );
  return fromCode(design);
}

const MARK = /^\/\/ Designed on Tonette \((\w+)\)/m;
type Loose = Record<string, unknown>;

/** Each of the 44 in full, however it's written. */
const complete = (sounds: Record<string, unknown>) =>
  Object.keys(sounds)
    .filter(isCoded)
    .sort()
    .map((name) => {
      const sound = {
        ...defaults,
        ...(sounds[name] as Partial<Sound>),
      } as Loose;
      return [name, Object.keys(defaults).map((key) => sound[key])];
    });
/** Tells whether a file still has the sounds it was given. */
const markOf = (sounds: Record<string, unknown>) =>
  createHash("sha256")
    .update(JSON.stringify(complete(sounds)))
    .digest("hex")
    .slice(0, 8);

function newFile(sounds: CodedSounds, typed: boolean) {
  const note = `// Designed on Tonette (${markOf(sounds)}). Change them in the toolbar on localhost, or\n// design more at ${SITE} and add those.\n`;
  const code = soundsFile(sounds);
  return (
    note +
    (typed
      ? code
      : code
          .replace(/^import type[^\n]*\n\n/, "")
          .replace(" satisfies SoundSet", ""))
  );
}

/** What a file gets, with the sounds this project added itself kept. */
function updated(code: string, name: string, sounds: CodedSounds) {
  const found = readObject(code, name);
  if (!found) return null;
  const own = Object.entries(found.object).filter(([name]) => !isCoded(name));
  const literal = soundsCode(sounds).replace(/^[^{]*/, "");
  const extra = own
    .map(([name, sound]) => {
      const key = /^[A-Za-z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
      const lines = Object.entries(sound as Loose).map(
        ([setting, value]) => `    ${setting}: ${JSON.stringify(value)},\n`,
      );
      return `  ${key}: ${lines.length ? `{\n${lines.join("")}  }` : "{}"},\n`;
    })
    .join("");
  const next =
    code.slice(0, found.from) +
    literal.replace(/\}$/, () => `${extra}}`) +
    code.slice(found.to);
  const [was, now] = [complete(found.object), complete(sounds)];
  const changed = now
    .filter(([name, values]) => {
      const before = was.find(([other]) => other === name);
      return JSON.stringify(before?.[1]) !== JSON.stringify(values);
    })
    .map(([name]) => name as string);
  return {
    changed,
    /** Whether someone changed them after they were put there. */
    edited: code.match(MARK)?.[1] !== markOf(found.object),
    code: next.replace(MARK, `// Designed on Tonette (${markOf(sounds)})`),
  };
}

/** The file behind an import, for the paths people commonly have. */
function follow(from: string, file: string) {
  const bases = from.startsWith(".")
    ? [resolve(dirname(file), from)]
    : /^[@~]\//.test(from)
      ? [join(root, "src", from.slice(2)), join(root, from.slice(2))]
      : [];
  return bases
    .flatMap((base) => [
      base,
      ...["ts", "tsx", "js", "jsx", "mjs"].map(
        (extension) => `${base}.${extension}`,
      ),
      ...["ts", "js"].map((extension) => join(base, `index.${extension}`)),
    ])
    .find((path) => /\.\w+$/.test(path) && existsSync(path));
}

// What it says and asks

const ask = async (question: string, yes: boolean) => {
  if (yes) return true;
  if (!process.stdin.isTTY)
    throw new Stop(
      "Nothing was changed. Add --yes to go ahead without being asked.",
    );
  const lines = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const answer = await lines.question(`${question} ${faint("(Y/n)")} `);
    return /^\s*(y|yes)?\s*$/i.test(answer);
  } finally {
    lines.close();
  }
};

interface Change {
  file: string;
  /** Null for one that goes away. */
  code: string | null;
  /** What to say, instead of the lines. */
  about?: string;
}

function preview(changes: Change[]) {
  for (const { file, code, about } of changes) {
    const is = existsSync(file);
    const verb = code === null ? "Delete" : is ? "Change" : "Create";
    console.log(
      `  ${verb.padEnd(9)}${show(file)}${about ? faint(`  ${about}`) : ""}`,
    );
    if (!is || code === null || about) continue;
    console.log();
    for (const { mark, text } of difference(read(file), code)) {
      const line = `    ${mark} ${text}`;
      console.log(
        mark === "+" ? green(line) : mark === "-" ? red(line) : faint(line),
      );
    }
    console.log();
  }
}

const apply = (changes: Change[]) => {
  for (const { file, code } of changes)
    if (code === null) rmSync(file);
    else writeFileSync(file, code);
};

/** What goes in the layout, or without React in the code the page starts with. */
const byHand = (from: string | null, react = true) =>
  !react
    ? [
        `import { listen, setSounds } from "${packageName}/vanilla";`,
        `import { sounds } from "${from}";`,
        "",
        "setSounds(sounds);",
        "listen();",
      ].map((line) => (line ? `    ${line}` : ""))
    : [
        `import { Sounds } from "${packageName}";`,
        ...(from ? [`import { sounds } from "${from}";`] : []),
        "",
        from ? "<Sounds sounds={sounds} />" : "<Sounds />",
      ].map((line) => (line ? `    ${line}` : ""));

async function add(code: string | undefined, yes: boolean) {
  const packages = dependencies();
  const sounds = code === undefined ? null : await designOf(code);
  const react = !!packages.react;
  if (!react && !sounds)
    throw new Stop(
      `This isn't a React app. See "Without React" in ${guideUrl}, or run this in the folder of your app.`,
    );
  const changes: Change[] = [];
  /** What's left for the person, if this can't do it. */
  let left: string[] = [];

  const files = sources();
  const [has, ...others] = rendered(files);
  const place = has || !react ? null : placeOf(packages);
  const typed = existsSync(join(root, "tsconfig.json"));
  // Next.js makes a page of everything in `pages`, so not in there.
  const near = has ?? place?.file;
  const folder = !near
    ? existsSync(join(root, "src"))
      ? join(root, "src")
      : root
    : basename(dirname(near)) === "pages"
      ? dirname(dirname(near))
      : dirname(near);

  /** Where the sounds are now: the file, and their name in it. */
  let from: { file: string; name: string } | null = null;
  let given = false;
  if (has) {
    const code = read(has);
    const [tag] = tagsOf(blankOut(code), "Sounds");
    const text = code.slice(tag.start, tag.end);
    given = /\ssounds\s*=/.test(text);
    const [, name] = text.match(/\ssounds\s*=\s*\{\s*([\w$]+)\s*\}/) ?? [];
    const found = name && importOf(code, name);
    const file = found && follow(found.from, has);
    if (file) from = { file, name: found.original };
  }

  if (sounds) {
    let target: string | null = null;
    const extension = typed ? "ts" : "js";
    if (!from) {
      // One from before that nothing uses yet, as when the layout was left to
      // the person.
      const file = join(folder, `sounds.${extension}`);
      const other = join(folder, `tonette-sounds.${extension}`);
      target =
        [other, file].find(
          (file) => existsSync(file) && MARK.test(read(file)),
        ) ?? null;
      if (target) from = { file: target, name: "sounds" };
    }
    if (from) {
      const next = updated(read(from.file), from.name, sounds);
      if (!next)
        throw new Stop(
          `${show(from.file)} has more in it than sounds, so it's left alone. Move the rest out of it, and run this again.`,
        );
      if (next.changed.length && next.edited) {
        const which = `${next.changed.length === 44 ? "all 44 sounds" : list(next.changed)}`;
        console.log(
          `\n${show(from.file)} was changed in this project. Your new design replaces ${which} in it.`,
        );
        if (!(await ask("Replace them?", yes)))
          return console.log("Nothing was changed.");
      }
      if (next.changed.length)
        changes.push({
          file: from.file,
          code: next.code,
          about: `${next.changed.length} of 44 sounds`,
        });
    } else {
      // Not over a file of theirs that happens to have the name.
      const name = ["sounds", "tonette-sounds"].find(
        (name) => !existsSync(join(folder, `${name}.${extension}`)),
      );
      if (!name)
        throw new Stop(
          `There's a sounds.${extension} in ${show(folder) || "this folder"} already, which <Sounds /> doesn't use. Move it, or give it to <Sounds sounds={sounds} /> and run this again.`,
        );
      target = join(folder, `${name}.${extension}`);
      changes.push({
        file: target,
        code: newFile(sounds, typed),
        about: "44 sounds",
      });
    }

    if (target) {
      const pathFrom = (file: string) => {
        const path = relative(dirname(file), target!)
          .replaceAll("\\", "/")
          .slice(0, -extname(target!).length);
        return path.startsWith(".") ? path : `./${path}`;
      };
      const imports = (file: string) =>
        `import { sounds } from "${pathFrom(file)}"`;
      if (has && !given && !others.length && !uses(read(has), "sounds")) {
        // It played its own until now.
        const code = read(has);
        const [tag] = tagsOf(blankOut(code), "Sounds");
        const at = tag.start + "<Sounds".length;
        changes.push({
          file: has,
          code: addImports(
            `${code.slice(0, at)} sounds={sounds}${code.slice(at)}`,
            [imports(has)],
          ),
        });
      } else if (has) left = byHand(pathFrom(has));
      else {
        const change =
          place &&
          (await layoutWith(
            place,
            "<Sounds sounds={sounds} />",
            [`import { Sounds } from "${packageName}"`, imports(place.file)],
            ["Sounds", "sounds"],
          ));
        if (change) changes.push(change);
        else
          left = byHand(
            near
              ? pathFrom(near)
              : `./${basename(target).replace(/\.\w+$/, "")}`,
            react,
          );
      }
    }
  } else if (!has) {
    const change =
      place &&
      (await layoutWith(
        place,
        "<Sounds />",
        [`import { Sounds } from "${packageName}"`],
        ["Sounds"],
      ));
    if (change) changes.push(change);
    else left = byHand(null);
  }

  const version = installed();
  const install =
    !packages[packageName] || !version || older(version, packageVersion);
  if (!install && !changes.length && !left.length)
    return console.log(
      sounds
        ? "\nThis project already has exactly these sounds."
        : `\nTonette is set up in ${show(has!)}. Your sounds are as they were.`,
    );

  const manager = managerOf();
  console.log();
  if (install)
    console.log(
      `  Install  ${packageName} ${packageVersion} ${faint(`with ${manager}`)}`,
    );
  preview(changes);
  if (!(await ask("Go ahead?", yes)))
    return console.log("Nothing was changed.");
  if (install) run(manager, "add");
  apply(changes);

  console.log(
    `\n${green("✓")} ${bold(has ? "Your sounds are updated." : "Your sounds are in.")}`,
  );
  if (!react)
    return console.log(
      `\nPut this in code that runs in the browser once, as your page loads:\n\n${left.join("\n")}\n\nThe toolbar to change them in your app needs React, so change these on\n${SITE} and add those.`,
    );
  if (left.length) {
    const where = near ? show(near) : "your root layout";
    console.log(
      `\nOne thing is left for you, as ${near ? `${where} isn't laid out the way this expects` : "this couldn't find your root layout"}.\nPut this in it once, after the rest of the page:\n\n${left.join("\n")}`,
    );
  }
  console.log(
    `\nStart your app and press a button. The toolbar is at the bottom right, on\nlocalhost only: production builds leave it out.`,
  );
  // Without anyone to ask it's mostly an agent, and the README has the rest.
  if (yes)
    console.log(
      faint(
        `\nCoding agents: node_modules/${packageName}/README.md says what to check and suggest next.`,
      ),
    );
}

/** A layout with the element in it, or null to leave it alone. */
async function layoutWith(
  { file, add }: Place,
  element: string,
  imports: string[],
  names: string[],
): Promise<Change | null> {
  const before = read(file);
  if (names.some((name) => uses(before, name))) return null;
  const inside = add(before.replaceAll("\r\n", "\n"), element);
  if (!inside) return null;
  const after = addImports(inside, imports);
  const code = before.includes("\r\n") ? after.replaceAll("\n", "\r\n") : after;
  return (await isSound(file, before, code)) ? { file, code } : null;
}

async function remove(yes: boolean) {
  const packages = dependencies();
  const files = sources();
  const changes: Change[] = [];
  const left: string[] = [];
  for (const file of rendered(files)) {
    let code = read(file);
    const [tag] = tagsOf(blankOut(code), "Sounds");
    const [, name] =
      code
        .slice(tag.start, tag.end)
        .match(/\ssounds\s*=\s*\{\s*([\w$]+)\s*\}/) ?? [];
    const found = name && importOf(code, name);
    const without = removeTag(code, "Sounds");
    if (!without) {
      left.push(show(file));
      continue;
    }
    code = removeImport(without, "Sounds");
    if (found && !uses(code.replace(found.text, ""), name)) {
      code = removeImport(code, name);
      const own = follow(found.from, file);
      const used =
        own &&
        files.some((other) => {
          if (other === file || other === own) return false;
          return [...read(other).matchAll(/from\s*["']([^"'\n]+)["']/g)].some(
            ([, from]) => follow(from, other) === own,
          );
        });
      const data = own && !used && readObject(read(own), found.original);
      if (data) {
        const edited = read(own).match(MARK)?.[1] !== markOf(data.object);
        changes.push({
          file: own,
          code: null,
          about: edited
            ? "your sounds, with changes made in this project"
            : "your sounds",
        });
      }
    }
    changes.push({ file, code });
  }
  const going = new Map(changes.map(({ file, code }) => [file, code]));
  for (const file of files) {
    const code = going.has(file) ? going.get(file)! : read(file);
    if (
      code &&
      new RegExp(`["']${packageName}(/vanilla)?["']`).test(code) &&
      !left.includes(show(file))
    )
      left.push(show(file));
  }
  const uninstall = !!packages[packageName] && !left.length;
  if (!changes.length && !uninstall)
    return console.log(
      left.length
        ? `\nTonette is still used in ${list(left)}. Take it out there first, then run this again.`
        : "\nTonette isn't in this project.",
    );
  const manager = managerOf();
  console.log();
  preview(changes);
  if (uninstall)
    console.log(`  Uninstall ${packageName} ${faint(`with ${manager}`)}`);
  if (!(await ask("Go ahead?", yes)))
    return console.log("Nothing was changed.");
  if (uninstall) run(manager, "remove");
  apply(changes);
  console.log(`\n${green("✓")} ${bold("Tonette is out.")}`);
  if (left.length)
    console.log(
      `\nThe package is still installed, as ${list(left)} ${left.length > 1 ? "use" : "uses"} it too.`,
    );
}

async function main() {
  const words = process.argv.slice(2);
  const yes = words.some((word) => word === "--yes" || word === "-y");
  const [command, code, ...more] = words.filter(
    (word) => !/^(--yes|-y)$/.test(word),
  );
  if (command === "--version" || command === "-v")
    return console.log(packageVersion);
  if (
    !command ||
    command === "help" ||
    command === "--help" ||
    command === "-h"
  )
    return console.log(HELP);
  if (command === "add" && !more.length) return add(code, yes);
  if (command === "remove" && !code) return remove(yes);
  throw new Stop(`There's no such command.\n\n${HELP}`);
}

main().catch((error: unknown) => {
  console.error(
    `\n${red("✗")} ${error instanceof Error ? error.message : error}`,
  );
  process.exitCode = 1;
});
