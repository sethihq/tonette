import { defaults, type Sound } from "./engine";
import { PINNED } from "./code-sets";

// A whole set as a short code, for `npx tonette add <code>`. It holds only what
// differs from one of the sets in code-sets.ts, which never change, so a code
// always gives the same sounds. Everything here is part of what old codes
// mean: never change the names, their order or the numbers. Something new goes
// in a second version, with this one kept for reading.

const VERSION = "1";

// prettier-ignore
const NAMES = [
  "tap", "toggle", "select", "tick", "type", "check", "open", "notify",
  "success", "error", "step", "like", "rate", "delete", "shutter", "digit",
  "unlock", "copy", "undo", "lift", "drop", "swipe", "add", "expand", "dialog",
  "failure", "warning", "info", "accept", "achievement", "progress",
  "complete", "count", "alarm", "refresh", "record", "stop", "send", "receive",
  "ring", "answer", "hangup", "connect", "disconnect",
] as const;

/** Each setting's lowest value, highest value and step, or its choices. */
const SETTINGS = {
  volume: [0, 1, 0.01],
  wave: ["sine", "triangle", "square", "sawtooth", "pulse"],
  material: ["none", "wood", "glass", "metal", "plastic"],
  strike: [0, 1, 0.01],
  tone: [0, 1, 0.01],
  pitch: [60, 4000, 1],
  bend: [-24, 24, 1],
  bendTime: [2, 400, 1],
  depth: [0, 1, 0.01],
  width: [0, 60, 1],
  metal: [0, 10, 0.1],
  ratio: [0.5, 8, 0.1],
  click: [0, 1, 0.01],
  clickTone: [200, 12000, 10],
  clickLength: [1, 400, 1],
  clicks: [1, 4, 1],
  swell: [0, 1, 0.01],
  attack: [1, 300, 1],
  hold: [0, 400, 5],
  decay: [5, 2000, 1],
  filter: ["none", "lowpass", "highpass", "bandpass"],
  cutoff: [100, 12000, 10],
  resonance: [0, 20, 0.5],
  sweep: [-4, 4, 0.1],
  notes: [1, 5, 1],
  interval: [-12, 12, 1],
  gap: [15, 400, 5],
  drive: [0, 1, 0.01],
  echo: [0, 1, 0.01],
  echoTime: [20, 600, 5],
  echoRepeats: [0, 0.85, 0.01],
  room: [0, 1, 0.01],
  roomSize: [0.1, 3, 0.1],
  pan: [-1, 1, 0.05],
  vary: [0, 400, 5],
} satisfies Record<keyof Sound, string[] | [number, number, number]>;

const KEYS = Object.keys(SETTINGS) as (keyof Sound)[];
const LETTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

export type SoundName = (typeof NAMES)[number];
export type CodedSounds = Record<SoundName, Sound>;
type Value = Sound[keyof Sound];

/** Whether a sound is one of the 44, and not one a project added itself. */
export const isCoded = (name: string): name is SoundName =>
  (NAMES as readonly string[]).includes(name);

/** How a setting's values are counted: every step of its slider, from 0. */
function counting(key: keyof Sound) {
  const setting: string[] | number[] = SETTINGS[key];
  if (typeof setting[0] === "string") {
    const choices = setting as string[];
    return {
      bits: Math.ceil(Math.log2(choices.length)),
      toCount: (value: Value) => choices.indexOf(value as string),
      toValue: (count: number) => choices[count] as Value | undefined,
    };
  }
  const [min, max, step] = setting as number[];
  const first = Math.round(min / step);
  const last = Math.round(max / step);
  const toValue = (count: number): Value | undefined =>
    first + count <= last
      ? Number(((first + count) * step).toFixed(3))
      : undefined;
  return {
    bits: Math.ceil(Math.log2(last - first + 1)),
    toCount: (value: Value) => {
      const count = Math.round((value as number) / step) - first;
      return count >= 0 && toValue(count) === value ? count : -1;
    },
    toValue,
  };
}

/** How a setting is written: on no sound, all alike, by a mask, or by a list. */
const NONE = 0;
const ALIKE = 1;
const MASK = 2;
const LIST = 3;
/** A value between two steps, which only much older work has. */
const EXACT = 4;

const MODE_BITS = 3;
const BASE_BITS = 4;
const NAME_BITS = 6;

class Writer {
  bits = "";
  add(value: number, bits: number) {
    this.bits += value.toString(2).padStart(bits, "0");
  }
  exact(value: number) {
    const view = new DataView(new ArrayBuffer(8));
    view.setFloat64(0, value);
    for (let i = 0; i < 8; i++) this.add(view.getUint8(i), 8);
  }
  toString() {
    // Zeros at the end say nothing: the reader adds them back.
    const bits = this.bits.replace(/0+$/, "");
    return (bits.match(/.{1,6}/g) ?? [])
      .map((six) => LETTERS[parseInt(six.padEnd(6, "0"), 2)])
      .join("");
  }
}

class Reader {
  at = 0;
  bits: string;
  constructor(text: string) {
    this.bits = Array.from(text, (letter) =>
      LETTERS.indexOf(letter).toString(2).padStart(6, "0"),
    ).join("");
  }
  take(bits: number) {
    const taken = this.bits.slice(this.at, this.at + bits).padEnd(bits, "0");
    this.at += bits;
    return parseInt(taken, 2);
  }
  exact() {
    const view = new DataView(new ArrayBuffer(8));
    for (let i = 0; i < 8; i++) view.setUint8(i, this.take(8));
    return view.getFloat64(0);
  }
  /** Whether there's more than what fills up the last letter. */
  get left() {
    return this.bits.length - this.at >= 6;
  }
}

/** Tells a code that was cut short or mistyped. Not a protection. */
function check(text: string) {
  let sum = 0x811c9dc5;
  for (let i = 0; i < text.length; i++)
    sum = Math.imul(sum ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return [12, 6, 0].map((by) => LETTERS[(sum >>> by) & 63]).join("");
}

/** Every sound with every default, which the others are written from. */
const blank = () =>
  Object.fromEntries(
    NAMES.map((name) => [name, { ...defaults }]),
  ) as CodedSounds;

let pinned: CodedSounds[] | undefined;
const sets = () =>
  (pinned ??= [blank(), ...PINNED.map((text) => read(text, [blank()]))]);

/** The sounds as what differs from one set, which goes first as its number. */
function write(sounds: CodedSounds, base: CodedSounds, number: number) {
  const out = new Writer();
  out.add(number, BASE_BITS);
  for (const key of KEYS) {
    const { bits, toCount } = counting(key);
    const changed = NAMES.flatMap((name, i) =>
      sounds[name][key] === base[name][key] ? [] : [i],
    );
    const values = changed.map((i) => sounds[NAMES[i]][key]);
    const counts = values.map(toCount);
    if (!changed.length) out.add(NONE, MODE_BITS);
    else if (counts.includes(-1)) {
      if (!values.every((value) => typeof value === "number"))
        throw new Error(`There's no ${key} called that.`);
      out.add(EXACT, MODE_BITS);
      out.add(changed.length, NAME_BITS);
      changed.forEach((i, at) => {
        out.add(i, NAME_BITS);
        out.exact(values[at] as number);
      });
    } else if (
      NAMES.every((name) => sounds[name][key] === values[0]) &&
      changed.length > 1
    ) {
      out.add(ALIKE, MODE_BITS);
      out.add(counts[0], bits);
    } else if ((changed.length + 1) * NAME_BITS < NAMES.length) {
      out.add(LIST, MODE_BITS);
      out.add(changed.length, NAME_BITS);
      changed.forEach((i, at) => {
        out.add(i, NAME_BITS);
        out.add(counts[at], bits);
      });
    } else {
      out.add(MASK, MODE_BITS);
      NAMES.forEach((_, i) => out.add(changed.includes(i) ? 1 : 0, 1));
      counts.forEach((count) => out.add(count, bits));
    }
  }
  return out.toString();
}

const damaged = () => new Error("That code isn't complete.");

/** Reads only known names, and only values a slider can have. */
function read(text: string, from: CodedSounds[]): CodedSounds {
  const input = new Reader(text);
  const base = from[input.take(BASE_BITS)];
  if (!base) throw damaged();
  const sounds = Object.fromEntries(
    NAMES.map((name) => [name, { ...base[name] }]),
  ) as CodedSounds;
  const set = (at: number, key: keyof Sound, value: Value | undefined) => {
    if (at >= NAMES.length || value === undefined) throw damaged();
    Object.assign(sounds[NAMES[at]], { [key]: value });
  };
  for (const key of KEYS) {
    const { bits, toValue } = counting(key);
    const mode = input.take(MODE_BITS);
    if (mode === ALIKE) {
      const value = toValue(input.take(bits));
      NAMES.forEach((_, i) => set(i, key, value));
    } else if (mode === MASK) {
      const changed = NAMES.map(() => input.take(1));
      changed.forEach((is, i) => {
        if (is) set(i, key, toValue(input.take(bits)));
      });
    } else if (mode === LIST) {
      for (let left = input.take(NAME_BITS); left > 0; left--)
        set(input.take(NAME_BITS), key, toValue(input.take(bits)));
    } else if (mode === EXACT) {
      const [min, max] = SETTINGS[key];
      if (typeof min !== "number" || typeof max !== "number") throw damaged();
      for (let left = input.take(NAME_BITS); left > 0; left--) {
        const at = input.take(NAME_BITS);
        const value = input.exact();
        set(at, key, value >= min && value <= max ? value : undefined);
      }
    } else if (mode !== NONE) throw damaged();
  }
  if (input.left) throw damaged();
  return sounds;
}

/** The code for a set. */
export function toCode(sounds: CodedSounds): string {
  const text = sets()
    .map((base, i) => write(sounds, base, i))
    .reduce((a, b) => (b.length < a.length ? b : a));
  return VERSION + check(text) + text;
}

/** The set a code has. Throws, in words for whoever pasted it, if it has none. */
export function fromCode(code: string): CodedSounds {
  if (!/^[\w-]+$/.test(code))
    throw new Error("That isn't a code from Tonette.");
  const [version, sum, text] = [code[0], code.slice(1, 4), code.slice(4)];
  if (/\d/.test(version) && version > VERSION)
    throw new Error("That code needs a newer version of Tonette.");
  if (version !== VERSION) throw new Error("That isn't a code from Tonette.");
  if (sum !== check(text)) throw damaged();
  return read(text, sets());
}

/** Only for making code-sets.ts. */
export const pin = (sounds: CodedSounds) => write(sounds, blank(), 0);
