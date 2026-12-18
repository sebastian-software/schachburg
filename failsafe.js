// Imported first by main.js. If the start fails, for example because of damaged
// local data, show a way out instead of an empty page.
let started = false;
export const booted = () => { started = true; };

function reset() {
  if (!confirm("Alle Profile, Sterne und Partien auf diesem Gerät werden gelöscht. Eine verbundene Familie bleibt auf dem Server, du musst sie danach aber neu verbinden. Wirklich zurücksetzen?")) return;
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith("schachburg")) localStorage.removeItem(k);
    // Also forget the player choice, so the fresh start asks who is playing.
    for (const k of Object.keys(sessionStorage)) if (k.startsWith("schachburg")) sessionStorage.removeItem(k);
  } catch {}
  location.reload();
}
function fail() {
  if (started || document.querySelector("#failure")) return;
  started = true;
  const box = document.createElement("div");
  box.id = "failure";
  box.setAttribute("role", "alertdialog");
  box.setAttribute("aria-labelledby", "failureTitle");
  box.innerHTML = `<h2 id="failureTitle">Etwas ist schiefgelaufen</h2>
 <p>Schachburg konnte nicht starten. Meistens hilft es, die Seite neu zu laden.</p>
 <button id="failureReload">Neu laden</button>
 <button class="quiet" id="failureReset">Lokale Daten zurücksetzen</button>`;
  // Inline styles, so this still works when the app's CSS is part of the problem.
  Object.assign(box.style, {
    position: "fixed", inset: "0", zIndex: "9999", display: "flex", flexDirection: "column",
    alignItems: "center", justifyContent: "center", gap: "14px", padding: "24px",
    textAlign: "center", background: "#071f40", color: "#fff", font: "600 1.05rem/1.4 system-ui, sans-serif",
  });
  box.querySelector("h2").style.margin = "0";
  box.querySelector("p").style.maxWidth = "28em";
  box.querySelectorAll("button").forEach((b, i) => Object.assign(b.style, {
    minHeight: "48px", minWidth: "240px", padding: "0 20px", borderRadius: "14px", font: "inherit",
    cursor: "pointer", border: i ? "2px solid #6d8fc7" : "0",
    background: i ? "transparent" : "#ffce52", color: i ? "#fff" : "#142749",
  }));
  // An open modal dialog would make this screen inert, and the half-started app may try to reopen one.
  for (const d of document.querySelectorAll("dialog[open]")) try { d.close(); } catch {}
  HTMLDialogElement.prototype.showModal = function () {};
  document.body.append(box);
  box.querySelector("#failureReload").focus();
}
// Handle the buttons before listeners of the half-started app can swallow the events.
for (const type of ["pointerdown", "keydown", "click"])
  window.addEventListener(type, (e) => {
    const button = started && e.target.closest?.("#failure button");
    if (!button) return;
    e.stopImmediatePropagation();
    if (type === "click") button.id === "failureReset" ? reset() : location.reload();
  }, true);
// Only errors during the start count. Later errors in a single button must not end a running game.
window.addEventListener("error", (e) => { if (e.error) fail(); });
