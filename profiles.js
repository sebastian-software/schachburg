import { animal, animalName, icon } from "./symbols.js";
import {
  avatars,
  change,
  defaults,
  fresh,
  maxProfiles,
  normalize,
  rejection,
  validId,
  validProfile,
} from "./backend/model.js";

const $ = (s) => document.querySelector(s);
const uid = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
const key = "schachburg.family.v1";
function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fallback;
  } catch {
    return fallback;
  }
}
// The family state this tab last read or stored. Anything else in storage came from another tab.
let persisted = null;
try {
  persisted = localStorage.getItem(key);
} catch {}
const initial = () => ({ profiles: [], active: null });
const object = (v) => v && typeof v === "object" && !Array.isArray(v);
// Keep every valid field of a damaged profile instead of failing on it later.
// Values of newer versions become defaults (see normalize).
function repair(p) {
  if (validProfile(p)) return normalize(p);
  if (!object(p) || !validId(p.id)) return null;
  const out = fresh(p.id, "Spieler", 0);
  for (const k of Object.keys(out))
    if (p[k] !== undefined && validProfile({ ...out, [k]: p[k] })) out[k] = p[k];
  if (Array.isArray(p.stars))
    out.stars = [...new Set(p.stars.filter((n) => Number.isInteger(n) && n >= 0 && n <= 4))];
  return normalize(out);
}
function team(g) {
  const ids = new Set();
  return {
    ...g,
    profiles: (Array.isArray(g.profiles) ? g.profiles : [])
      .map(repair)
      // No cut at maxProfiles: a profile set aside by the server or still on its
      // way there may exceed it. Creating more stays blocked until there is room.
      .filter((p) => p && !ids.has(p.id) && ids.add(p.id)),
    active: validId(g.active) ? g.active : null,
  };
}
function cloudGroup(c) {
  let events = Array.isArray(c.events) ? c.events.filter(object) : [],
    { seq, device } = c;
  // The server counts changes per device. The last queued change carries the counter, and keeping
  // the device lets the server skip a retried change. Otherwise continue as a new device.
  const counted = (n) => Number.isSafeInteger(n) && n > 0;
  const known = Number.isSafeInteger(seq) && seq >= 0;
  // Without a counter, an intact last number still is the counter.
  if (validId(device) && (known || counted(events.at(-1)?.seq))) {
    // The server drops a number it has seen, so queued numbers must grow. They were given one
    // after another: a run of damaged ones belongs right below the next growing number, or
    // up to the counter at the end. Only a run without room gets numbers above the counter.
    const out = [];
    let last = 0;
    for (let i = 0; i < events.length; ) {
      if (counted(events[i].seq) && events[i].seq > last) {
        last = events[i++].seq;
        out.push(events[i - 1]);
        continue;
      }
      let j = i;
      while (j < events.length && !(counted(events[j].seq) && events[j].seq > last + j - i)) j++;
      const top = j < events.length ? events[j].seq - 1 : known ? seq : 0;
      let n = top - (j - i) >= last ? top - (j - i) : Math.max(last, top);
      for (; i < j; i++) out.push({ ...events[i], seq: ++n });
      last = n;
    }
    events = out;
    seq = Math.max(known ? seq : 0, last);
  } else {
    device = uid();
    events = events.map((e, i) => ({ ...e, seq: i + 1 }));
    seq = events.length;
  }
  return team({ ...c, device, events, seq });
}
// Stored data may come from an older version, another tab or a broken write.
function sane(raw) {
  const d = object(raw) ? raw : {};
  const guest = repair({ ...d.guest, id: "0".repeat(32), name: "Gast", avatar: 0 });
  const c = d.cloud;
  return {
    ...d,
    local: team(object(d.local) ? d.local : initial()),
    // Keep a damaged connection rather than silently losing the family access.
    cloud:
      object(c) && typeof c.server === "string" ? cloudGroup(c) : null,
    guest: {
      ...Object.fromEntries(Object.keys(defaults).map((k) => [k, guest[k]])),
      stars: guest.stars,
    },
  };
}
const data = sane(read(key, null));
const group = () => data.cloud || data.local;
export const current = () =>
  group().profiles.find((p) => p.id === group().active) || data.guest;
export const gameKey = () => "schachburg.game." + (current().id || "guest");
// The values the game last took over. rememberPrefs() stores only what differs from them,
// so it never reverts a newer value that another tab stored meanwhile.
let shown = {};
export const profilePrefs = () =>
  (shown = Object.fromEntries(
    Object.keys(defaults).map((k) => [k, current()[k] ?? defaults[k]]),
  ));
let timer,
  running,
  status = "",
  failed = false,
  notice = "",
  // Skipped changes stay visible until the next manual sync.
  notes = new Set(),
  storageIssue = false;
// Shown as a warning dot on the profile button. Being offline is not a failure.
export const trouble = () =>
  storageIssue
    ? "Speichern nicht möglich"
    : failed && data.cloud && navigator.onLine !== false
      ? "Abgleich gestört"
      : "";
// Set once the family record was removed on purpose, e.g. by the reset of the
// start failure screen in another tab. Writing now would bring the old data back.
let wiped = false;
function wipe() {
  if (wiped) return;
  wiped = true;
  clearTimeout(timer);
  location.reload();
}
function removed() {
  try {
    if (persisted !== null && localStorage.getItem(key) === null) wipe();
  } catch {}
  return wiped;
}
function store() {
  if (removed()) return;
  try {
    const value = JSON.stringify(data);
    localStorage.setItem(key, value);
    persisted = value;
  } catch {
    storageIssue = true;
  }
}
if (!read(key, null)) {
  const old = read("schachburg", {});
  data.guest = sane({
    guest: { ...old.prefs, stars: read("schachburg-solved", []) },
  }).guest;
  try {
    if (old.moves)
      localStorage.setItem(
        gameKey(),
        JSON.stringify({ ...old, training: true }),
      );
  } catch {}
  store();
}
function forget(id) {
  try {
    localStorage.removeItem("schachburg.game." + id);
  } catch {}
}
export function localGame(k = gameKey()) {
  return read(k, {});
}
export const newGameId = uid;
// Two windows showing the same game both see it end. Only the first one counts it.
const recordedKey = "schachburg.recorded";
export function claimResult(id) {
  if (removed()) return false;
  const ids = read(recordedKey, []);
  const list = Array.isArray(ids) ? ids : [];
  if (list.includes(id)) return false;
  try {
    localStorage.setItem(recordedKey, JSON.stringify([id, ...list].slice(0, 20)));
  } catch {}
  return true;
}
export function keepGame(state, k = gameKey()) {
  if (removed()) return;
  try {
    localStorage.setItem(k, JSON.stringify(state));
  } catch {
    storageIssue = true;
  }
}
// Another tab may have written since its storage event reached us. Build on its state,
// so no tab reuses a sequence number or drops queued events and stars.
let adopt = () => {};
function latest() {
  let stored;
  try {
    stored = localStorage.getItem(key);
  } catch {
    return;
  }
  // A failed write leaves the older value in storage; that is no change from another tab.
  if (stored && stored !== persisted) adopt(stored, true);
  else removed();
}
export function record(event) {
  event.id = event.id ?? current().id;
  const device = data.cloud?.device;
  latest();
  const g = group();
  // Another tab connected, disconnected or replaced the family this change was meant for.
  if (
    data.cloud?.device !== device ||
    (event.kind !== "add" && !g.profiles.some((p) => p.id === event.id))
  )
    return;
  change(g.profiles, event);
  if (data.cloud) {
    g.events.push({ ...event, seq: ++g.seq });
    schedule();
  }
  store();
  return g.profiles.find((p) => p.id === event.id);
}
export function rememberPrefs(prefs) {
  const id = current().id;
  latest();
  if (current().id !== id) return;
  for (const k of Object.keys(defaults)) {
    if (prefs[k] === shown[k] || (current()[k] ?? defaults[k]) === prefs[k])
      continue;
    shown[k] = prefs[k];
    if (id) record({ kind: "edit", key: k, value: prefs[k] });
    else {
      data.guest[k] = prefs[k];
      store();
    }
  }
}
export function solve(lesson) {
  const id = current().id;
  latest();
  const p = id ? group().profiles.find((x) => x.id === id) : data.guest;
  if (!p || p.stars.includes(lesson)) return;
  if (id) record({ kind: "star", lesson, id });
  else {
    data.guest.stars.push(lesson);
    store();
  }
}
function schedule() {
  clearTimeout(timer);
  timer = setTimeout(() => sync(), 800);
}
function endpoint(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error("Bitte die vollständige HTTPS-Adresse eingeben.");
  }
  if (
    (url.protocol !== "https:" &&
      !(
        url.protocol === "http:" &&
        ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname)
      )) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw Error("Bitte eine HTTPS-Serveradresse ohne Zugangsdaten eingeben.");
  return url.href.replace(/\/+$/, "");
}
// AbortSignal.timeout is missing before Safari 16.
function deadline(ms) {
  if (AbortSignal.timeout) return AbortSignal.timeout(ms);
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}
async function request(g, code, events) {
  let res;
  try {
    res = await fetch(g.server + (code ? "/v1/connect" : "/v1/sync"), {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      cache: "no-store",
      signal: deadline(10000),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (code || g.token),
      },
      // partial: skip a rejected event and report it instead of refusing the batch.
      body: JSON.stringify({ device: g.device, events, partial: true }),
    });
  } catch {
    throw Error("Server nicht erreichbar. Deine Änderungen bleiben lokal.");
  }
  if (!res.ok)
    throw Error(
      {
        401: "Zugang ungültig. Bitte Code prüfen.",
        403: "Diese Spieladresse ist am Server nicht zugelassen.",
        429: "Zu viele Anfragen. Bitte später erneut versuchen.",
        422: "Änderung abgelehnt. Ist die Familie voll?",
      }[res.status] ||
        "Abgleich fehlgeschlagen. Deine Änderungen bleiben lokal.",
    );
  const result = await res.json().catch(() => null);
  if (
    !object(result) ||
    !Array.isArray(result.profiles) ||
    result.profiles.length > maxProfiles ||
    !result.profiles.every(validProfile) ||
    !Number.isSafeInteger(result.ack) ||
    result.ack < 0 ||
    result.ack > g.seq ||
    !result.family ||
    (code
      ? !/^[-_a-zA-Z0-9]{43}$/.test(result.token)
      : result.family !== g.family)
  )
    throw Error("Ungültige Serverantwort.");
  // Values of newer versions become defaults.
  result.profiles = result.profiles.map(normalize);
  // Servers before per-event rejections send no list.
  if (!Array.isArray(result.rejected)) result.rejected = [];
  return result;
}
let updateView = () => {};
const rejectedText = {
  full: "Familie voll: Ein neues Profil wurde nicht übernommen.",
  missing: "Änderungen für ein gelöschtes Profil wurden verworfen.",
  invalid: "Eine ungültige Änderung wurde verworfen.",
};
function sync() {
  const g = data.cloud;
  if (!g || running) return running;
  clearTimeout(timer);
  running = (async () => {
    try {
      do {
        const events = g.events.slice(0, 10);
        // An imported profile can include 50 results. Respect the API's 8 KiB limit.
        while (
          events.length > 1 &&
          new Blob([JSON.stringify({ device: g.device, events, partial: true })])
            .size > 8192
        )
          events.pop();
        const result = await request(g, null, events);
        latest();
        if (data.cloud !== g) {
          if (data.cloud?.events.length) schedule();
          return;
        }
        if (result.ack < (events.at(-1)?.seq ?? 0))
          throw Error("Änderung nicht bestätigt.");
        // The server skipped these events. A new profile that did not fit into
        // the family stays on this device as a local profile with all its games.
        // Check the state, not only the report: a retry after a lost response
        // no longer lists the rejection.
        const reasons = new Map(result.rejected.map((r) => [r.seq, r.reason]));
        const aside = new Set();
        for (const event of events) {
          if (event.seq > result.ack || aside.has(event.id)) continue;
          const own =
            event.kind === "add" && g.profiles.find((p) => p.id === event.id);
          if (own && !result.profiles.some((p) => p.id === own.id)) {
            data.local.profiles.push(own);
            aside.add(own.id);
            notes.add(
              reasons.get(event.seq) === "full"
                ? `Familie voll: „${own.name}“ ist jetzt ein lokales Profil auf diesem Gerät.`
                : `„${own.name}“ ist nicht in der Familie und bleibt als lokales Profil auf diesem Gerät.`,
            );
          } else if (reasons.has(event.seq))
            notes.add(
              rejectedText[reasons.get(event.seq)] || rejectedText.invalid,
            );
        }
        const pending = g.events.filter(
          (e) => e.seq > result.ack && !aside.has(e.id),
        );
        // The server decides about events that no longer fit. Keep a new
        // profile until then, so that it can still become a local one.
        for (const event of pending)
          try {
            change(result.profiles, event);
          } catch (e) {
            if (event.kind === "add" && rejection(e) === "full")
              result.profiles.push(normalize(event.profile));
          }
        for (const p of g.profiles)
          if (
            !aside.has(p.id) &&
            !result.profiles.some((x) => x.id === p.id)
          )
            forget(p.id);
        const before = current().id;
        g.profiles = result.profiles;
        g.events = pending;
        store();
        // Another device deleted the profile in use. Switch to the guest before
        // the next batch, so nothing stores its game as the guest's.
        if (g.events.length && current().id !== before) updateView();
      } while (g.events.length);
      status = "Abgeglichen";
      failed = false;
      noteSync();
    } catch (e) {
      // Another tab may have connected a different family meanwhile.
      if (data.cloud?.device === g.device) {
        status = e.message;
        failed = true;
      }
    } finally {
      running = null;
      updateView();
    }
  })();
  return running;
}
// record() checks each change against the current family, which another device may have changed meanwhile.
const reason = (e) =>
  ({
    "Familie voll": "Die Familie ist schon voll.",
    "Profil fehlt": "Dieses Profil gibt es nicht mehr.",
  })[e.message] || "Das hat leider nicht geklappt. Versuch es bitte noch einmal.";
// Kept outside the family record, so a plain sync does not wake other tabs.
const syncedKey = "schachburg.synced";
function noteSync() {
  if (removed()) return;
  try {
    localStorage.setItem(syncedKey, String(Date.now()));
  } catch {}
}
function last() {
  const t = Number(read(syncedKey, 0));
  return t
    ? " · Zuletzt abgeglichen " +
        new Date(t).toLocaleString("de-DE", {
          dateStyle: "short",
          timeStyle: "short",
        })
    : "";
}
export function profiles({ modal, activate: start, apply, showRating }) {
  const dialog = $("dialog");
  let playing = current().id;
  function activate() {
    playing = current().id;
    start();
  }
  function choose(id) {
    latest();
    // Another tab replaced the family: its refresh shows the new players.
    if (id && !group().profiles.some((p) => p.id === id)) return;
    notice = "";
    group().active = id;
    store();
    dialog.close();
    activate();
  }
  function menu() {
    const g = group(),
      p = current();
    modal(
      "Wer spielt?",
      `<div id="family"></div>
 <div class="profileActions"><button id="create" ${g.profiles.length >= maxProfiles ? "disabled" : ""}>${icon("Plus")} Neues Profil</button>${p.id ? '<button id="edit">Bearbeiten</button>' : ""}</div>
 <button class="quiet" id="profileRating">Meine Elo ansehen</button>
 <button id="connection" class="quiet">${data.cloud ? "Familie verbunden · Verwalten" : "Familie verbinden"}</button>
 <small id="state"></small>`,
      () => {
        const list = $("#family");
        for (const item of [...g.profiles, data.guest]) {
          const btn = document.createElement("button");
          btn.className = "member";
          btn.setAttribute("aria-pressed", String(item === p));
          btn.innerHTML =
            "<span></span><div><b></b><small></small></div><strong></strong>";
          btn.querySelector("span").innerHTML = item.id ? animal(item.avatar) : icon("UserRound");
          btn.querySelector("b").textContent = item.name || "Gast";
          btn.querySelector("small").textContent = item.id
            ? item.wins +
              (item.wins === 1 ? " Sieg · " : " Siege · ") +
              item.draws +
              " Remis · " +
              item.losses +
              (item.losses === 1 ? " Niederlage" : " Niederlagen")
            : "Nur auf diesem Gerät";
          if (item.goalElo) btn.querySelector("small").append(" · Ziel " + item.goalElo);
          const score = btn.querySelector("strong");
          score.innerHTML = icon("Star");
          if (item.id) score.prepend(item.elo + " Elo · ");
          score.append(" " + item.stars.length);
          btn.onclick = () => choose(item.id || null);
          list.append(btn);
        }
        // A notice stays until the menu has shown it once.
        $("#state").textContent =
          notice ||
          (storageIssue
            ? "Speichern im Browser nicht möglich."
            : data.cloud
              ? message()
              : "Lokal auf diesem Gerät");
        notice = "";
        $("#profileRating").onclick = () => showRating(menu);
        $("#create").onclick = () => edit(null);
        if ($("#edit")) $("#edit").onclick = () => edit(p);
        $("#connection").onclick = connection;
      },
    );
  }
  function edit(p, saved, back = menu) {
    let avatar = p?.avatar ?? group().profiles.length % avatars.length;
    modal(
      p ? "Profil bearbeiten" : "Neues Profil",
      `<label>Spitzname<input id="nickname" maxlength="20" autocomplete="off" placeholder="z. B. Fuchs" aria-describedby="notice"></label>
 <label>Ziel-Elo<select id="goalElo" aria-describedby="goalHelp"></select></label>
 <small id="goalHelp">Mit Hugo kannst du auf dein Ziel hin trainieren. Je höher es ist, desto kleinere Fehler zeigt er dir.</small>
 <div id="avatars">${avatars.map((a, i) => '<button data-avatar="' + i + '" aria-label="' + animalName(i) + '">' + animal(i) + "</button>").join("")}</div>
 ${!p && !current().id ? '<label><input id="guestProgress" type="checkbox"> Sterne und Einstellungen vom Gast übernehmen</label>' : ""}
 <small id="notice" role="alert">${data.cloud ? "Alle verbundenen Geräte sehen dieses Profil." : "Dieses Profil bleibt auf diesem Gerät."}</small><button id="saveProfile">Speichern</button>${p ? '<button class="quiet" id="removeProfile">Profil löschen</button>' : ""}<button class="quiet" id="cancelEdit">Zurück</button>`,
      () => {
        const nickname = $("#nickname");
        nickname.value = p?.name || "";
        const goal = $("#goalElo");
        goal.add(new Option("Kein Ziel", "0"));
        for (let elo = 800; elo <= 2400; elo += 50)
          goal.add(new Option(elo + " Elo", String(elo)));
        goal.value = String(p?.goalElo || 0);
        nickname.oninput = () => nickname.removeAttribute("aria-invalid");
        const fail = (text) => {
          $("#notice").textContent = text;
          nickname.setAttribute("aria-invalid", "true");
          nickname.focus();
        };
        const draw = () =>
          document
            .querySelectorAll("[data-avatar]")
            .forEach((b) =>
              b.setAttribute(
                "aria-pressed",
                String(+b.dataset.avatar === avatar),
              ),
            );
        draw();
        $("#avatars").onclick = (e) => {
          const button = e.target.closest("[data-avatar]");
          if (button) {
            avatar = +button.dataset.avatar;
            draw();
          }
        };
        $("#cancelEdit").onclick = back;
        if (p) $("#removeProfile").onclick = () => remove(p);
        $("#saveProfile").onclick = () => {
          const name = nickname.value.trim();
          if (
            !validProfile(fresh(uid(), name, avatar)) ||
            group().profiles.some(
              (x) =>
                x.id !== p?.id && x.name.toLowerCase() === name.toLowerCase(),
            )
          ) {
            fail("Bitte wähle einen anderen Spitznamen.");
            return;
          }
          const profile = p || fresh(uid(), name, avatar);
          try {
            if (p) {
              for (const [key, value] of Object.entries({ name, avatar, goalElo: +goal.value }))
                if (value !== p[key] && !record({ kind: "edit", key, value, id: p.id }))
                  throw Error("Profil fehlt");
            } else {
              if ($("#guestProgress")?.checked)
                Object.assign(profile, profilePrefs(), {
                  stars: [...data.guest.stars],
                });
              profile.goalElo = +goal.value;
              // Without a result another tab replaced the family meanwhile.
              if (!record({ kind: "add", id: profile.id, profile }))
                throw Error("Familie geändert");
            }
          } catch (e) {
            $("#notice").textContent = reason(e);
            return;
          }
          choose(profile.id);
          if (!p) saved?.();
        };
      },
    );
  }
  function remove(p) {
    modal(
      "Profil löschen",
      `<p id="removeText"></p><button id="confirmRemove">Endgültig löschen</button><button class="quiet" id="keepProfile">Abbrechen</button>`,
      () => {
        $("#removeText").textContent =
          `„${p.name}“ wird ${data.cloud ? "auf allen verbundenen Geräten" : "auf diesem Gerät"} gelöscht. Elo, Siege, Sterne, Einstellungen und die laufende Partie gehen verloren. Das lässt sich nicht rückgängig machen.`;
        $("#keepProfile").onclick = () => edit(p);
        $("#confirmRemove").onclick = () => {
          record({ kind: "remove", id: p.id });
          forget(p.id);
          if (group().active === p.id) group().active = null;
          store();
          activate();
          menu();
        };
      },
    );
  }
  function message() {
    return (
      [...notes, running ? "Abgleich läuft …" : status || "Verbunden"].join(
        " ",
      ) +
      (data.cloud?.events.length
        ? " · " + data.cloud.events.length + " ausstehend"
        : "") +
      (failed ? last() : "")
    );
  }
  function connection() {
    if (data.cloud) {
      const g = data.cloud;
      modal(
        "Familienserver",
        `<small id="host"></small><p id="state"></p><button id="sync">Jetzt abgleichen</button>
 ${data.local.profiles.length && g.profiles.length < maxProfiles ? '<button class="quiet" id="import">Lokales Profil kopieren</button>' : ""}
 <button class="quiet" id="disconnect">Verbindung trennen</button><small>Danach sind wieder deine lokalen Profile sichtbar. Die Familie bleibt auf dem Server. Noch nicht übertragene Änderungen gehen beim Trennen verloren.</small><button class="quiet" id="back">Zu den Profilen</button>`,
        () => {
          $("#host").textContent = g.server;
          $("#state").textContent = message();
          $("#sync").onclick = async () => {
            const btn = $("#sync");
            btn.disabled = true;
            notes.clear();
            await sync();
            btn.disabled = false;
          };
          $("#back").onclick = menu;
          if ($("#import"))
            $("#import").onclick = () => {
              modal(
                "Profil kopieren",
                '<label>Lokales Profil<select id="copyFrom"></select></label><small>Spitzname, Avatar, Statistik, Elo-Verlauf, Sterne und Einstellungen werden einmalig in die Familie kopiert. Das lokale Original bleibt erhalten. Die Partie bleibt hier.</small><p role="alert" id="notice"></p><button id="copy">In Familie kopieren</button><button class="quiet" id="back">Zurück</button>',
                () => {
                  const select = $("#copyFrom");
                  for (const p of data.local.profiles)
                    select.add(
                      new Option(p.name + " · " + p.elo + " Elo", p.id),
                    );
                  select.onchange = () => {
                    const local = data.local.profiles.find(
                      (p) => p.id === select.value,
                    );
                    const exists = g.profiles.some(
                      (x) => x.name.toLowerCase() === local.name.toLowerCase(),
                    );
                    $("#copy").disabled = exists;
                    $("#copy").textContent = exists
                      ? "Name bereits vergeben"
                      : "In Familie kopieren";
                  };
                  select.onchange();
                  $("#back").onclick = connection;
                  $("#copy").onclick = () => {
                    const local = data.local.profiles.find(
                      (p) => p.id === select.value,
                    );
                    const profile = { ...local, id: uid() };
                    try {
                      if (!record({ kind: "add", id: profile.id, profile }))
                        throw Error("Familie geändert");
                    } catch (e) {
                      $("#notice").textContent = reason(e);
                      return;
                    }
                    choose(profile.id);
                  };
                },
              );
            };
          $("#disconnect").onclick = () => {
            // Another tab may have queued changes or replaced the connection since this dialog opened.
            const same = () => (latest(), data.cloud?.device === g.device);
            if (
              !same() ||
              (data.cloud.events.length &&
                !confirm("Nicht übertragene Änderungen wirklich verwerfen?")) ||
              !same()
            )
              return;
            clearTimeout(timer);
            data.cloud = null;
            status = "";
            failed = false;
            notes.clear();
            store();
            activate();
            menu();
          };
        },
      );
      return;
    }
    modal(
      "Familie verbinden",
      `<label>Serveradresse<input type="url" autocomplete="off" id="server" placeholder="https://…"></label>
 <label>Zugangscode<input type="password" id="code" autocomplete="off" spellcheck="false"></label>
 <small>Nur mit einem vertrauten Server verbinden. Das Gerät behält den Familienzugang bis zum Trennen. Lokale Profile und Partien werden nicht hochgeladen.</small>
 <p role="status" id="notice"></p>
 <button id="connect">Verbinden</button><button class="quiet" id="back">Zurück</button>`,
      () => {
        $("#back").onclick = menu;
        const btn = $("#connect");
        btn.onclick = async () => {
          btn.disabled = true;
          try {
            const code = $("#code").value.trim();
            if (!code) throw Error("Bitte Zugangscode eingeben.");
            const g = {
              ...initial(),
              server: endpoint($("#server").value.trim()),
              device: uid(),
              events: [],
              seq: 0,
            };
            const response = await request(g, code, []);
            if (!dialog.open || btn !== $("#connect")) return;
            data.cloud = {
              ...g,
              profiles: response.profiles,
              token: response.token,
              family: response.family,
              active: response.profiles[0]?.id || null,
            };
            status = "Abgeglichen";
            failed = false;
            noteSync();
            store();
            activate();
            menu();
          } catch (e) {
            if (btn === $("#connect")) $("#notice").textContent = e.message;
          } finally {
            btn.disabled = false;
          }
        };
      },
    );
  }
  // Still selected, but no longer in the family: not a deliberate switch to the guest.
  const gone = (id) => id && !current().id && group().active === id;
  function warnGone() {
    notice = "Dein Profil ist nicht mehr in der Familie. Du spielst jetzt als Gast.";
    if ((dialog.open && $("#family")) || (!dialog.open && !$("#welcome")?.open)) menu();
  }
  updateView = () => {
    // The active profile may be gone after a server reset. Never let its game land in the guest slot.
    const lost = gone(playing);
    // An open dialog may edit or delete the vanished profile.
    if (lost && dialog.open && !$("#family")) dialog.close();
    if (current().id !== playing) activate();
    else apply();
    if (lost) warnGone();
    else if (dialog.open && $("#family")) menu();
    else if ($("#state") && data.cloud) $("#state").textContent = message();
  };
  $("#profiles").onclick = menu;
  adopt = (stored, writing) => {
    let incoming;
    try {
      incoming = sane(JSON.parse(stored));
    } catch {
      return;
    }
    persisted = stored;
    const previous = current().id;
    const changedDevice = data.cloud?.device !== incoming.cloud?.device;
    // A status from another connection must not stick to the new one.
    if (changedDevice) {
      status = "";
      failed = false;
    }
    Object.assign(data, incoming);
    const lost = gone(previous);
    const refresh =
      changedDevice || current().id !== previous
        ? () => {
            dialog.close();
            activate();
            if (lost) warnGone();
          }
        : updateView;
    // A write in progress finishes for the player it started with; the game follows afterwards.
    if (writing) setTimeout(refresh);
    else refresh();
  };
  // Other tabs must not continue writing with a stale sequence or a revoked session.
  window.addEventListener("storage", (event) => {
    // Local data was reset in another tab. Start over without writing the old state back.
    if (
      event.storageArea === localStorage &&
      (event.key === null || (event.key === key && event.newValue === null)) &&
      persisted !== null
    )
      return wipe();
    if (
      event.key !== key ||
      !event.newValue ||
      event.newValue !== localStorage.getItem(key) ||
      event.newValue === persisted
    )
      return;
    persisted = event.newValue;
    if (event.newValue !== JSON.stringify(data)) adopt(event.newValue);
  });
  window.addEventListener("online", sync);
  let hidden = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hidden = Date.now();
      if (data.cloud?.events.length) sync();
    } else if (Date.now() - hidden > 30000) sync();
  });
  sync();
  return {
    menu, choose,
    players: () => [...group().profiles, data.guest],
    canCreate: () => group().profiles.length < maxProfiles,
    create: (saved, back) => edit(null, saved, back),
  };
}
