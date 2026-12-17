const supported = import.meta.env.PROD && "serviceWorker" in navigator;
let state = "loading";
const labels = {
  loading: "Offline-Paket wird vorbereitet …",
  ready: "Offline bereit",
  failed: "Offline-Paket unvollständig",
  unsupported: "Offline-Speicher nicht verfügbar",
};
function show(value) {
  state = value;
  const label = document.querySelector("#offlineState");
  if (!label) return;
  label.textContent = labels[state];
  document.querySelector("#offlineRetry").hidden = state !== "failed";
  renderPacks();
}
export function bindOffline() {
  show(state);
  renderUpdate();
  document.querySelector("#updateApp").onclick = update;
  document.querySelector("#offlineRetry").onclick = start;
  if (state === "ready") check();
}
// Hugo's school voice and the device-player music load on first use. Families
// can store them in advance and see honestly what is available offline.
const packNames = {
  school: "Hugos Stimme in der Schule",
  music: "Musik über Geräteplayer",
};
let packs = {},
  packError = {};
const loadingPacks = new Set();
function ask(message, wait = 30000) {
  const worker = navigator.serviceWorker?.controller;
  if (!worker) return Promise.resolve();
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    // An older worker does not know pack messages and never answers.
    const timeout = setTimeout(() => {
      channel.port1.close();
      resolve();
    }, wait);
    channel.port1.onmessage = ({ data }) => {
      clearTimeout(timeout);
      channel.port1.close();
      resolve(data);
    };
    worker.postMessage(message, [channel.port2]);
  });
}
async function refreshPacks() {
  const data = await ask("offline-packs");
  if (data && typeof data === "object") packs = data;
  packError = {};
  renderPacks();
}
async function loadPack(pack) {
  loadingPacks.add(pack);
  delete packError[pack];
  renderPacks();
  const data = await ask({ pack }, 10 * 60 * 1000);
  loadingPacks.delete(pack);
  if (data?.packs) packs = data.packs;
  if (!data?.ok) packError[pack] = true;
  renderPacks();
}
function renderPacks() {
  const box = document.querySelector("#offlinePacks");
  if (!box) return;
  box.hidden = state !== "ready" || !Object.keys(packs).length;
  box.replaceChildren(
    ...Object.entries(packs)
      .filter(([pack]) => packNames[pack])
      .map(([pack, { size, total, cached }]) => {
        const row = document.createElement("p");
        const label = document.createElement("small");
        const complete = cached >= total;
        label.textContent =
          packNames[pack] +
          " · " +
          (loadingPacks.has(pack)
            ? "wird geladen …"
            : packError[pack]
              ? "Laden fehlgeschlagen. Bitte später erneut versuchen."
              : complete
                ? "Offline bereit"
                : cached
                  ? `teilweise offline (${cached} von ${total})`
                  : "lädt beim ersten Gebrauch");
        row.append(label);
        if (!complete) {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "quiet";
          button.dataset.pack = pack;
          button.disabled = loadingPacks.has(pack);
          button.textContent =
            "Für offline laden (" +
            (size / 1e6).toLocaleString("de-DE", {
              maximumFractionDigits: 1,
            }) +
            " MB)";
          button.onclick = () => loadPack(pack);
          row.append(button);
        }
        return row;
      }),
  );
}
let checking = false;
function check() {
  const worker = navigator.serviceWorker.controller;
  if (!worker || checking) return;
  checking = true;
  const channel = new MessageChannel();
  const timeout = setTimeout(() => {
    checking = false;
    channel.port1.close();
    show("failed");
  }, 30000);
  channel.port1.onmessage = ({ data }) => {
    clearTimeout(timeout);
    checking = false;
    channel.port1.close();
    show(data ? "ready" : "failed");
    if (data) refreshPacks();
  };
  worker.postMessage("check-offline", [channel.port2]);
}
const running = document.querySelector('meta[name="app-version"]')?.content;
let registration,
  waiting,
  target,
  switched = false,
  applying = false;
let searching = false,
  lastSearch = 0,
  notice = "";
const sw = navigator.serviceWorker;

function renderUpdate() {
  const ready = !!waiting || switched;
  const gear = document.querySelector("#gear");
  gear.classList.toggle("hasUpdate", ready);
  gear.title = ready ? "Einstellungen · Update verfügbar" : "Einstellungen";
  gear.setAttribute("aria-label", gear.title);
  const button = document.querySelector("#updateApp");
  if (!button) return;
  document.querySelector("#appVersion").textContent = running
    ? "Version " + running
    : "Entwicklungsversion";
  const installing = registration?.installing;
  button.hidden = !supported || !registration || !sw?.controller;
  button.disabled = applying || (!ready && (!!installing || searching));
  button.classList.toggle("ready", ready);
  button.textContent = applying
    ? "Neustart …"
    : ready
      ? "Jetzt aktualisieren"
      : "Auf Updates prüfen";
  document.querySelector("#updateStatus").textContent = ready
    ? "Update" +
      (target ? " " + target : "") +
      " bereit. Beim Neustart bleibt deine Partie erhalten."
    : installing && sw?.controller
      ? "Update wird geladen …"
      : searching
        ? "Suche nach Updates …"
        : notice;
}

function inspect() {
  const worker = registration.waiting;
  if (worker !== waiting) {
    waiting = worker;
    target = "";
    if (worker) {
      const channel = new MessageChannel();
      channel.port1.onmessage = ({ data }) => {
        channel.port1.close();
        if (worker !== waiting) return;
        target = data;
        renderUpdate();
      };
      worker.postMessage("version", [channel.port2]);
    }
  }
  renderUpdate();
}

function watch() {
  const worker = registration.installing;
  if (worker) {
    notice = "";
    worker.addEventListener("statechange", () => {
      if (worker.state === "redundant") {
        if (!sw.controller) show("failed");
        else notice = "Update unvollständig. Bitte später erneut prüfen.";
      }
      inspect();
    });
  }
  inspect();
}

async function search(manual = false) {
  if (!registration || searching || applying || !sw.controller) return;
  inspect();
  if (waiting || switched || registration.installing) return;
  if (!manual && Date.now() - lastSearch < 15 * 60 * 1000) return;
  if (!navigator.onLine) {
    notice = "Offline · Zum Prüfen bitte verbinden.";
    return renderUpdate();
  }
  lastSearch = Date.now();
  searching = true;
  notice = "";
  renderUpdate();
  try {
    await registration.update();
    if (manual && !registration.installing && !registration.waiting && !notice)
      notice = "Du hast die aktuelle Version.";
  } catch {
    notice = "Update-Prüfung nicht möglich. Bitte später erneut versuchen.";
  } finally {
    searching = false;
    inspect();
  }
}

function update() {
  if (switched) return location.reload();
  if (!waiting) return search(true);
  applying = true;
  renderUpdate();
  waiting.postMessage("activate-update");
  setTimeout(() => {
    applying = false;
    inspect();
  }, 10000);
}

async function start() {
  if (!supported) return show("unsupported");
  show("loading");
  if (sw.controller) check();
  if (registration && sw.controller) return;
  try {
    const existing = await sw.getRegistration();
    registration =
      (existing?.active || existing?.installing || existing?.waiting) &&
      existing.scope === new URL("./", location.href).href
        ? existing
        : await sw.register("./sw.js", { updateViaCache: "none" });
    registration.addEventListener("updatefound", watch);
    watch();
    if (sw.controller) search();
    else if (registration.active?.state === "activated")
      registration.active.postMessage("claim");
    else if (
      !registration.installing &&
      !registration.active &&
      !registration.waiting
    )
      show("failed");
  } catch {
    if (!sw.controller) show("failed");
  }
}
if (supported) {
  sw.addEventListener("message", ({ data }) => {
    if (data === "offline-packs") refreshPacks();
  });
  let controller = sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (sw.controller && controller && sw.controller !== controller) {
      // Only restart the window where the player chose to update.
      if (applying) return location.reload();
      switched = true;
    }
    controller = sw.controller;
    renderUpdate();
    check();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) search();
  });
  window.addEventListener("online", () => {
    if (state === "failed" || !registration) start();
    search(true);
  });
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone)
    navigator.storage?.persist?.().catch(() => {});
}
start();
