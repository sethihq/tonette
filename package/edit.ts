// Changes to someone's code, made on its text so that nothing else in it moves.
// Each gives null when the code isn't how it expects it: it's then left alone,
// and the person gets the lines to add.

/** The code with its comments and what's in quotes blanked out, as long. */
export function blankOut(code: string) {
  return code.replace(
    /\/\*[^]*?\*\/|\/\/[^\n]*|(["'])(?:\\.|(?!\1)[^\\\n])*\1|`(?:\\.|[^\\`])*`/g,
    (match) =>
      /^["'`]/.test(match)
        ? match[0] + match.slice(1, -1).replace(/[^\n]/g, " ") + match[0]
        : match.replace(/[^\n]/g, " "),
  );
}

export interface Tag {
  start: number;
  end: number;
  /** Whether it ends in `/>`. */
  closed: boolean;
}

/** Every tag of a component, however many lines it takes. */
export function tagsOf(blank: string, name: string): Tag[] {
  return [...blank.matchAll(new RegExp(`<${name}(?![\\w.$-])`, "g"))].map(
    ({ index }) => {
      let depth = 0;
      let end = index;
      for (; end < blank.length; end++) {
        if (blank[end] === "{") depth++;
        else if (blank[end] === "}") depth--;
        else if (blank[end] === ">" && depth === 0) break;
      }
      return { start: index, end: end + 1, closed: blank[end - 1] === "/" };
    },
  );
}

const indentAt = (code: string, at: number) =>
  code.slice(code.lastIndexOf("\n", at - 1) + 1).match(/^[ \t]*/)![0];
/** Whether there's nothing before it on its line. */
const startsLine = (code: string, at: number) =>
  /^[ \t]*$/.test(code.slice(code.lastIndexOf("\n", at - 1) + 1, at));
const unitOf = (code: string) =>
  /^\t/m.test(code)
    ? "\t"
    : /^ {4}\S/m.test(code) && !/^ {2}\S/m.test(code)
      ? "    "
      : "  ";

/** Puts an element last in `<body>`. */
export function addToBody(code: string, element: string) {
  const blank = blankOut(code);
  const ends = [...blank.matchAll(/<\/body\s*>/g)];
  const opens = tagsOf(blank, "body");
  if (ends.length !== 1 || opens.length !== 1 || opens[0].closed) return null;
  const at = ends[0].index;
  const indent = indentAt(code, at);
  const inside = indent + unitOf(code);
  if (startsLine(code, at)) {
    const line = code.lastIndexOf("\n", at - 1) + 1;
    return `${code.slice(0, line)}${inside}${element}\n${code.slice(line)}`;
  }
  // `<body>{children}</body>` on one line gets a line for each.
  const { end } = opens[0];
  const children = code.slice(end, at);
  if (children.includes("\n"))
    return code.slice(0, at) + element + code.slice(at);
  return `${code.slice(0, end)}\n${inside}${children.trim()}\n${inside}${element}\n${indent}${code.slice(at)}`;
}

/** Puts an element right after a component, in a fragment if it's alone. */
export function addAfter(code: string, name: string, element: string) {
  const blank = blankOut(code);
  const tags = tagsOf(blank, name);
  if (tags.length !== 1 || !tags[0].closed) return null;
  const { start, end } = tags[0];
  const before = blank.slice(0, start).trimEnd();
  const own = code.slice(start, end);
  const indent = indentAt(code, start);
  const unit = unitOf(code);
  if (/[^=]>$/.test(before) && !/<\/?$/.test(before))
    return startsLine(code, start)
      ? `${code.slice(0, end)}\n${indent}${element}${code.slice(end)}`
      : code.slice(0, end) + element + code.slice(end);

  const fragment = (at: string) =>
    [
      `${at}<>`,
      ...own
        .split("\n")
        .map((line, i) => (i ? unit + line : `${at}${unit}${line}`)),
      `${at}${unit}${element}`,
      `${at}</>`,
    ].join("\n");
  if (/\($/.test(before)) {
    if (startsLine(code, start))
      return `${code.slice(0, start - indent.length)}${fragment(indent)}${code.slice(end)}`;
    // `render(<App />)`
    return `${code.slice(0, start)}\n${fragment(indent + unit)}${/^\s*,/.test(blank.slice(end)) ? "" : ","}\n${indent}${code.slice(end)}`;
  }
  if (/(\breturn|=>)$/.test(before))
    return `${code.slice(0, start)}(\n${fragment(indent + unit)}\n${indent})${code.slice(end)}`;
  return null;
}

/** Adds imports after the others, in the file's own style. */
export function addImports(code: string, imports: string[]) {
  const blank = blankOut(code);
  const all = [
    ...blank.matchAll(/^import\b(?!\s*\()[^;"']*(["'])[^"'\n]*\1[ \t]*;?/gm),
  ];
  const last = all.at(-1);
  const quote = all.length ? last![1] : '"';
  const semicolon = !all.length || all.some(([text]) => text.endsWith(";"));
  const lines = imports
    .map((line) => line.replaceAll('"', quote) + (semicolon ? ";" : ""))
    .join("\n");
  if (last) {
    const end = last.index + last[0].length;
    return `${code.slice(0, end)}\n${lines}${code.slice(end)}`;
  }
  // Under a "use client", which has to stay first.
  const directive = blank.match(/^\s*(["'])use \w+\1;?|^\s*(["']) +\2;?/);
  const at = directive ? directive[0].length : 0;
  return at
    ? `${code.slice(0, at)}\n\n${lines}${code.slice(at)}`
    : `${lines}\n\n${code}`;
}

/** Whether a name is used in the code, other than in text. */
export const uses = (code: string, name: string) =>
  new RegExp(`(?<![\\w$.-])${name}(?![\\w$-])`).test(blankOut(code));

/** A file's import of something from somewhere, with the name it has there. */
export function importOf(code: string, name: string) {
  for (const { 0: text, 1: names, 3: from, index } of code.matchAll(
    /^import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*(["'])([^"'\n]+)\2[ \t]*;?/gm,
  ))
    for (const part of names.split(",")) {
      const [original, local = original] = part.trim().split(/\s+as\s+/);
      if (local === name) return { text, index, from, original, names };
    }
  return null;
}

/** Takes one name out of an import, or all of it if it was the only one. */
export function removeImport(code: string, name: string) {
  const found = importOf(code, name);
  if (!found) return code;
  const rest = found.names
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && part.split(/\s+as\s+/).at(-1) !== name);
  const end = found.index + found.text.length;
  if (!rest.length)
    return code.slice(0, found.index) + code.slice(end).replace(/^\r?\n/, "");
  return (
    code.slice(0, found.index) +
    found.text.replace(/\{[^}]*\}/, `{ ${rest.join(", ")} }`) +
    code.slice(end)
  );
}

/** Takes an element out, with its line if that's all there is on it. */
export function removeTag(code: string, name: string) {
  const [tag, ...others] = tagsOf(blankOut(code), name);
  if (!tag?.closed || others.length) return null;
  const line = code.lastIndexOf("\n", tag.start - 1) + 1;
  const after = code.slice(tag.end);
  return startsLine(code, tag.start) && /^[ \t]*(\r?\n|$)/.test(after)
    ? code.slice(0, line) + after.replace(/^[ \t]*\r?\n?/, "")
    : code.slice(0, tag.start) + after;
}

type Literal = string | number | boolean | null | { [key: string]: Literal };

/**
 * Reads `export const name = { … }` as data, without running any of it. Null
 * if there's more to it than names, numbers and text.
 */
export function readObject(code: string, name: string) {
  const start = code.match(
    new RegExp(
      `(?:^|\\n)(?:export )?const ${name}(?:\\s*:[^=\\n]+)?\\s*=\\s*(?=\\{)`,
    ),
  );
  if (!start) return null;
  const from = start.index! + start[0].length;
  let at = from;
  const skip = () => {
    at += code.slice(at).match(/^(?:\s|\/\/[^\n]*|\/\*[^]*?\*\/)*/)![0].length;
  };
  const token = (pattern: RegExp) => {
    skip();
    const [text] = code.slice(at, at + 400).match(pattern) ?? [];
    if (text === undefined) throw new Error();
    at += text.length;
    return text;
  };
  const isNext = (letter: string) => {
    skip();
    return code[at] === letter;
  };
  const text = (quoted: string) =>
    quoted.slice(1, -1).replace(/\\(.)/g, (_, letter: string) => {
      if (/[\\"']/.test(letter)) return letter;
      throw new Error();
    });
  const TEXT = /^(?:"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')/;
  const value = (depth: number): Literal => {
    if (isNext("{") && depth < 4) {
      const object: { [key: string]: Literal } = Object.create(null);
      at++;
      while (!isNext("}")) {
        const key =
          isNext('"') || isNext("'") ? text(token(TEXT)) : token(/^[\w$]+/);
        token(/^:/);
        object[key] = value(depth + 1);
        if (!isNext("}")) token(/^,/);
      }
      at++;
      return object;
    }
    if (isNext('"') || isNext("'")) return text(token(TEXT));
    const word = token(
      /^(?:true|false|null|[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?![\w$])/i,
    );
    return word === "true"
      ? true
      : word === "false"
        ? false
        : word === "null"
          ? null
          : Number(word);
  };
  try {
    const object = value(0) as { [key: string]: Literal };
    return { object, from, to: at };
  } catch {
    return null;
  }
}

/** The lines that came or went, with a few around them, for people to read. */
export function difference(before: string, after: string) {
  const [a, b] = [before.split("\n"), after.split("\n")];
  const longest = Array.from(
    { length: a.length + 1 },
    () => new Uint16Array(b.length + 1),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      longest[i][j] =
        a[i] === b[j]
          ? longest[i + 1][j + 1] + 1
          : Math.max(longest[i + 1][j], longest[i][j + 1]);
  const lines: { mark: " " | "+" | "-"; text: string }[] = [];
  let [i, j] = [0, 0];
  while (i < a.length || j < b.length)
    if (i < a.length && j < b.length && a[i] === b[j]) {
      lines.push({ mark: " ", text: a[i++] });
      j++;
    } else if (
      i < a.length &&
      (j === b.length || longest[i + 1][j] >= longest[i][j + 1])
    )
      lines.push({ mark: "-", text: a[i++] });
    else lines.push({ mark: "+", text: b[j++] });
  const near = (at: number) =>
    lines.slice(Math.max(at - 1, 0), at + 2).some(({ mark }) => mark !== " ");
  return lines.flatMap((line, at) =>
    near(at)
      ? [line]
      : at > 0 && near(at - 1)
        ? [{ mark: " " as const, text: "…" }]
        : [],
  );
}
