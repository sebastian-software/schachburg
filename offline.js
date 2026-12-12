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
}
export function bindOffline() {
  show(state);
  renderUpdate();
  document.querySelector("#updateApp").onclick = update;
  document.querySelector("#offlineRetry").onclick = start;
  if (state === "ready") check();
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
