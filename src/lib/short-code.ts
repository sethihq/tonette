// A saved design's name in its link: eight letters and numbers from what's in
// it, so the same design always has the same one, and whoever gets a design
// can tell that it's the right one. With 100,000 of them, the chance that any
// two share a name is about 1 in 200, and the second is then refused.

/** Without i, l, o and u, which are easily misread. */
const LETTERS = "0123456789abcdefghjkmnpqrstvwxyz";
const LENGTH = 8;

export const isShortCode = (text: string) =>
  text.length === LENGTH && Array.from(text).every((l) => LETTERS.includes(l));

const primes: number[] = [];
for (let n = 2; primes.length < 64; n++)
  if (primes.every((prime) => n % prime)) primes.push(n);
/** The first 32 bits after the point, as SHA-256 takes its constants. */
const fraction = (value: number) => ((value % 1) * 2 ** 32) | 0;
const K = primes.map((prime) => fraction(Math.cbrt(prime)));
const START = primes.slice(0, 8).map((prime) => fraction(Math.sqrt(prime)));

/**
 * The start of a text's SHA-256. The browser has its own, but only gives it
 * later, and the page has to have the link at once.
 */
function hash(text: string) {
  const bytes = new TextEncoder().encode(text);
  const blocks = Math.ceil((bytes.length + 9) / 64);
  const view = new DataView(new ArrayBuffer(blocks * 64));
  bytes.forEach((byte, i) => view.setUint8(i, byte));
  view.setUint8(bytes.length, 0x80);
  view.setUint32(blocks * 64 - 4, bytes.length * 8);

  const turn = (x: number, by: number) => (x >>> by) | (x << (32 - by));
  const sum = [...START];
  const w = new Int32Array(64);
  for (let block = 0; block < blocks; block++) {
    for (let i = 0; i < 16; i++) w[i] = view.getInt32(block * 64 + i * 4);
    for (let i = 16; i < 64; i++) {
      const [a, b] = [w[i - 15], w[i - 2]];
      w[i] =
        w[i - 16] +
        (turn(a, 7) ^ turn(a, 18) ^ (a >>> 3)) +
        w[i - 7] +
        (turn(b, 17) ^ turn(b, 19) ^ (b >>> 10));
    }
    let [a, b, c, d, e, f, g, h] = sum;
    for (let i = 0; i < 64; i++) {
      const one =
        (h +
          (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) +
          ((e & f) ^ (~e & g)) +
          K[i] +
          w[i]) |
        0;
      const two =
        ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) +
          ((a & b) ^ (a & c) ^ (b & c))) |
        0;
      [h, g, f, e, d, c, b, a] = [
        g,
        f,
        e,
        (d + one) | 0,
        c,
        b,
        a,
        (one + two) | 0,
      ];
    }
    [a, b, c, d, e, f, g, h].forEach((x, i) => (sum[i] = (sum[i] + x) | 0));
  }
  return sum;
}

/** The name for a design, given as its long code (code.ts). */
export function shortCode(design: string): string {
  const [first, second] = hash(design);
  const bits = [first, second]
    .map((word) => (word >>> 0).toString(2).padStart(32, "0"))
    .join("");
  return Array.from(
    { length: LENGTH },
    (_, i) => LETTERS[parseInt(bits.slice(i * 5, i * 5 + 5), 2)],
  ).join("");
}
