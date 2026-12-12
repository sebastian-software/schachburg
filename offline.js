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
async function start() {
  if (!supported) return show("unsupported");
  show("loading");
  if (navigator.serviceWorker.controller) return check();
  try {
    const registration = await navigator.serviceWorker.register("./sw.js", {
      updateViaCache: "none",
    });
    const installing = registration.installing;
    if (installing)
      installing.addEventListener("statechange", () => {
        if (
          installing.state === "redundant" &&
          !navigator.serviceWorker.controller
        )
          show("failed");
      });
    if (navigator.serviceWorker.controller) check();
    else if (!installing && !registration.active && !registration.waiting)
      show("failed");
    else if (registration.active && registration.active.state === "activated") {
      // A reopened standalone window can have an active worker before control.
      registration.active.postMessage("claim");
    }
  } catch {
    if (!navigator.serviceWorker.controller) show("failed");
  }
}
if (supported) {
  navigator.serviceWorker.addEventListener("controllerchange", check);
  window.addEventListener("online", () => {
    if (state === "failed") start();
  });
  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone)
    navigator.storage?.persist?.().catch(() => {});
}
start();
