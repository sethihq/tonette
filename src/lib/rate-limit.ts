// Counts in this server's own memory. A busy site runs on a few of them, so
// someone can get a little more than this, which is fine: it's there to stop
// one person or script from using this to fetch the web, or filling it up.

const MINUTE = 60_000;

/**
 * Says whether someone may go ahead, and then counts it. `all` is for everyone
 * together, so that many addresses don't get around it.
 */
function limit(each: number, all: number) {
  const seen = new Map<string, number[]>();
  const room = (key: string, most: number, now: number) => {
    const recent = (seen.get(key) ?? []).filter((at) => now - at < MINUTE);
    seen.set(key, recent);
    return recent.length < most;
  };
  return (request: Request, now = Date.now()): boolean => {
    // Vercel sets this one itself, so nobody can make theirs up.
    const who = request.headers.get("x-real-ip") ?? "someone";
    // Nothing is kept about anyone for longer than it's needed.
    for (const [key, times] of seen)
      if (now - (times.at(-1) ?? 0) >= MINUTE) seen.delete(key);
    const ok = room(who, each, now) && room("", all, now);
    if (ok) for (const key of [who, ""]) seen.get(key)!.push(now);
    else if (!seen.get(who)?.length) seen.delete(who);
    return ok;
  };
}

/** Reading a site to match. More than anyone tries by hand. */
export const mayRead = limit(10, 120);
/** Saving a design. */
export const maySave = limit(10, 120);
/** Opening one, which a whole office may do from one address. */
export const mayOpen = limit(60, 600);

export const tooMany = () =>
  Response.json(
    { error: "Too many at once" },
    { status: 429, headers: { "Retry-After": "60" } },
  );

/** Browsers say when another site asks. Some things are only for our page. */
export const isElsewhere = (request: Request) => {
  const from = request.headers.get("sec-fetch-site");
  return !!from && from !== "same-origin";
};
