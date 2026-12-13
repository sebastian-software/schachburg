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
const fields = {
  name: nameOK,
  avatar: (n) => integer(n, avatars.length - 1),
  effects: (v) => typeof v === "boolean",
  explore: (v) => typeof v === "boolean",
  theme: (s) => ["wood", "lake", "moss", "stadium", "jungle", "aurora"].includes(s),
  pieces: (s) =>
    ["ink", "berry", "gold", "team", "pals", "monkeys", "festival", "magic"].includes(s),
  sound: (b) => typeof b === "boolean",
  tutor: (b) => typeof b === "boolean",
};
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
export function validProfile(p) {
  return (
    p &&
    validId(p.id) &&
    Object.entries(fields).every(([k, test]) =>
      test(p[k] === undefined ? defaults[k] : p[k]),
    ) &&
    integer(p.elo, 4000) &&
    (p.eloHistory === undefined || validHistory(p.eloHistory, p.elo)) &&
    ["wins", "losses", "draws"].every((k) => integer(p[k], 1000000)) &&
    Array.isArray(p.stars) &&
    p.stars.length <= 5 &&
    p.stars.every((n) => integer(n, 4)) &&
    Object.keys(p).every((k) => Object.hasOwn(fresh("", "", 0), k))
  );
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

export function change(profiles, event) {
  const { id, kind } = event;
  const p = profiles.find((x) => x.id === id);
  if (
    kind === "add" &&
    !p &&
    validProfile(event.profile) &&
    id === event.profile.id
  ) {
    if (profiles.length >= maxProfiles) throw new Error("Familie voll");
    profiles.push(structuredClone(event.profile));
    return;
  }
  if (!p) throw new Error("Profil fehlt");
  if (
    kind === "edit" &&
    typeof event.key === "string" &&
    Object.hasOwn(fields, event.key) &&
    fields[event.key](event.value)
  ) {
    p[event.key] = event.value;
  } else if (kind === "star" && integer(event.lesson, 4)) {
    if (!p.stars.includes(event.lesson)) p.stars.push(event.lesson);
  } else if (kind === "result") {
    updateRating(p, event);
    p[event.score === 1 ? "wins" : event.score === 0 ? "losses" : "draws"]++;
  } else throw new Error("Ungültige Änderung");
}
