// Shared by the browser and the API. Only these fields cross the network.
export const avatars = [
  "🦊",
  "🐼",
  "🐻",
  "🐯",
  "🦉",
  "🐸",
  "🐧",
  "🐱",
  "🐵",
  "🐘",
  "🐰",
  "🐦",
];
export const defaults = {
  effects: true,
  explore: false,
  goalElo: 0,
  theme: "wood",
  pieces: "ink",
  sound: true,
  tutor: true,
};
export const maxProfiles = 12;
export const validId = (id) =>
  typeof id === "string" && /^[a-f0-9]{32}$/.test(id);
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const nameOK = (n) =>
  typeof n === "string" &&
  n === n.trim() &&
  n.length > 0 &&
  n.length <= 20 &&
  !/[<>\p{C}]/u.test(n);
// Known values of this version. Newer apps may add themes, piece sets, avatars or
// settings. Readers keep working with defaults instead of rejecting the family.
const choices = {
  avatar: avatars.map((_, i) => i),
  theme: ["wood", "lake", "moss", "stadium", "jungle", "aurora"],
  pieces: ["ink", "berry", "gold", "team", "pals", "monkeys", "festival", "magic"],
};
const flag = (v) => typeof v === "boolean";
const word = (s) => typeof s === "string" && /^[a-z][a-z0-9-]{0,23}$/.test(s);
const fields = {
  name: nameOK,
  avatar: (n) => integer(n, 63),
  effects: flag,
  explore: flag,
  goalElo: n => n === 0 || (integer(n, 2400) && n >= 800 && n % 50 === 0),
  theme: word,
  pieces: word,
  sound: flag,
  tutor: flag,
};
const known = (k, v) => fields[k](v) && (!choices[k] || choices[k].includes(v));
const lessons = 32;
export function fresh(id, name, avatar) {
  return {
    id,
    name,
    avatar,
    ...defaults,
    elo: 1000,
    eloHistory: [],
    wins: 0,
    losses: 0,
    draws: 0,
    stars: [],
  };
}
// Strict where it matters for access and rating, tolerant for appearance.
// Unknown fields from newer versions are allowed here and dropped by normalize.
export function validProfile(p) {
  return (
    !!p &&
    typeof p === "object" &&
    !Array.isArray(p) &&
    validId(p.id) &&
    nameOK(p.name) &&
    Object.entries(fields).every(
      ([k, test]) => p[k] === undefined || test(p[k]),
    ) &&
    p.avatar !== undefined &&
    integer(p.elo, 4000) &&
    (p.eloHistory === undefined || validHistory(p.eloHistory, p.elo)) &&
    ["wins", "losses", "draws"].every((k) => integer(p[k], 1000000)) &&
    Array.isArray(p.stars) &&
    p.stars.length <= lessons &&
    p.stars.every((n) => integer(n, lessons - 1)) &&
    Object.keys(p).length <= 40
  );
}
// The shape this version understands: known fields only, unknown values as defaults.
export function normalize(p) {
  const out = fresh(p.id, p.name, 0);
  for (const k of Object.keys(fields))
    if (k !== "name") out[k] = known(k, p[k]) ? p[k] : (defaults[k] ?? 0);
  for (const k of ["elo", "wins", "losses", "draws"]) out[k] = p[k];
  out.stars = [...new Set(p.stars)].filter((n) => integer(n, 4));
  if (p.eloHistory === undefined) delete out.eloHistory;
  else out.eloHistory = structuredClone(p.eloHistory);
  return out;
}
export function rating(elo, opponent, score) {
  const expected = 1 / (1 + 10 ** ((opponent - elo) / 400));
  return Math.max(
    100,
    Math.min(4000, Math.round(elo + 32 * (score - expected))),
  );
}
// Keep the wire format compact. Order is the order in which ratings were applied,
// even when two devices submit offline games on different days.
const historyLimit = 50;
const validTime = (t) => integer(t, 253402300799);
function validHistory(history, elo) {
  return (
    Array.isArray(history) &&
    history.length <= historyLimit &&
    history.every((row, i) => {
      if (!Array.isArray(row) || row.length !== 5) return false;
      const [time, before, after, opponent, score] = row;
      return (
        validTime(time) &&
        integer(before, 4000) &&
        integer(opponent, 3190) &&
        opponent >= 400 &&
        [0, 0.5, 1].includes(score) &&
        rating(before, opponent, score) === after &&
        (i + 1 === history.length
          ? after === elo
          : after === history[i + 1]?.[1])
      );
    })
  );
}

export function updateRating(
  player,
  { opponent, score, time = Math.floor(Date.now() / 1000) },
) {
  if (
    !validTime(time) ||
    ![0, 0.5, 1].includes(score) ||
    !integer(opponent, 3190) ||
    opponent < 400
  )
    throw new Error("Ungültiges Ergebnis");
  const before = player.elo;
  player.elo = rating(before, opponent, score);
  const history = (player.eloHistory ??= []);
  history.push([time, before, player.elo, opponent, score]);
  if (history.length > historyLimit) history.shift();
}

// Reasons travel to the client. A rejected event is skipped, not retried.
class Rejected extends Error {
  constructor(message, reason) {
    super(message);
    this.reason = reason;
  }
}
export const rejection = (e) =>
  e instanceof Rejected ? e.reason : "invalid";
export function change(profiles, event) {
  const { id, kind } = event;
  const p = profiles.find((x) => x.id === id);
  if (
    kind === "add" &&
    !p &&
    validProfile(event.profile) &&
    id === event.profile.id
  ) {
    if (profiles.length >= maxProfiles)
      throw new Rejected("Familie voll", "full");
    profiles.push(normalize(event.profile));
    return;
  }
  // Deleting twice, e.g. on two devices, is fine.
  if (kind === "remove" && validId(id)) {
    if (p) profiles.splice(profiles.indexOf(p), 1);
    return;
  }
  if (!p) throw new Rejected("Profil fehlt", "missing");
  if (kind === "edit" && typeof event.key === "string") {
    // Settings of newer versions are ignored until this version knows them.
    // Rating, statistics and stars change only through their own events.
    if (!Object.hasOwn(fields, event.key)) {
      if (Object.hasOwn(fresh("", "", 0), event.key))
        throw new Rejected("Ungültige Änderung", "invalid");
      return;
    }
    if (!fields[event.key](event.value))
      throw new Rejected("Ungültige Änderung", "invalid");
    if (known(event.key, event.value)) p[event.key] = event.value;
  } else if (kind === "star" && integer(event.lesson, 4)) {
    if (!p.stars.includes(event.lesson)) p.stars.push(event.lesson);
  } else if (kind === "result") {
    updateRating(p, event);
    p[event.score === 1 ? "wins" : event.score === 0 ? "losses" : "draws"]++;
  } else throw new Rejected("Ungültige Änderung", "invalid");
}
