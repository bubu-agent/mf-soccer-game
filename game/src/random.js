// A tiny seeded random generator (mulberry32) so staged screenshots and
// scripted playtests are reproducible from a seed, while live play still
// gets fresh entropy from Math.random when no seed is given.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function jitter(rng, amount) {
  return (rng() * 2 - 1) * amount;
}
