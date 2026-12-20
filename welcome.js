import { animal, icon } from "./symbols.js";

const timeout = 30 * 60 * 1000;
const key = "schachburg.lastChoice";
export function welcome({ players, current, choose, create, canCreate, pause, resume, setup }) {
  const panel = document.querySelector("#welcome");
  const modal = document.querySelector("dialog");
  // Chromium fires "close" only with the next frame. Until then the picker
  // still counts as open, so an early key or tap cannot reopen it.
  let last = 0, timer, starting = false, missed, tapped, picking = false;
  try { last = Number(sessionStorage.getItem(key)) || 0; } catch {}

  function active() {
    last = Date.now();
    try { sessionStorage.setItem(key, String(last)); } catch {}
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (document.hidden || picking) return;
    const left = timeout - (Date.now() - last);
    if (!last || left <= 0 || left > timeout) show(false);
    else timer = setTimeout(schedule, left);
  }
  // Escape may close the dialog without a cancelable event, so wrap up on close.
  function finish() {
    panel.close();
  }
  panel.onclose = () => {
    picking = false;
    const same = current().id === before;
    active();
    if (starting) return newGame();
    resume();
    // Replay the board tap that woke the app, unless someone else took over.
    if (same && missed) document.querySelector('#board [data-s="' + missed + '"]')?.click();
    missed = null;
  };
  let before;
  function newGame() {
    starting = false;
    missed = null;
    setup();
    const row = document.createElement("p");
    row.className = "whoPlays";
    row.innerHTML = "<span></span><b></b>";
    const change = document.createElement("button");
    change.id = "switchPlayer";
    change.className = "quiet";
    change.textContent = "Wechseln";
    change.setAttribute("aria-label", "Spieler wechseln");
    change.onclick = () => {
      modal.close();
      show(true);
    };
    row.append(change);
    document.querySelector("#gameSetup").prepend(row);
    modal.querySelector("#mode").addEventListener("change", who);
    who();
  }
  // Show the current player in the setup, also after a rename in another tab.
  function who() {
    const row = modal.open && modal.querySelector(".whoPlays");
    if (!row) return;
    const p = current();
    row.querySelector("span").innerHTML = p.id ? animal(p.avatar) : icon("UserRound");
    const white = modal.querySelector("#mode").value === "two";
    row.querySelector("b").textContent = (white ? "Weiß · " : "") + (p.name || "Gast");
  }
  function show(start) {
    starting = start;
    if (!panel.open) before = current().id;
    pause();
    clearTimeout(timer);
    panel.querySelector("#cancelWelcome").hidden = !starting;
    const list = panel.querySelector("#players");
    list.replaceChildren();
    for (const p of players()) {
      const button = document.createElement("button");
      button.className = "playerChoice";
      if (!p.id) button.id = "guest";
      button.innerHTML = (p.id ? animal(p.avatar) : icon("UserRound")) +
        "<b></b><small></small>" + icon("ChevronRight");
      button.querySelector("b").textContent = p.name || "Gast";
      button.querySelector("small").textContent = p.id ? p.elo + " Elo" : "Ohne Profil spielen";
      button.onclick = () => {
        if (current() !== p) choose(p.id || null);
        finish();
      };
      list.append(button);
    }
    const add = panel.querySelector("#addPlayer");
    add.hidden = !canCreate();
    add.innerHTML = icon("UserRoundPlus") + "Neues Profil";
    add.onclick = () => {
      modal.close();
      create(finish, () => modal.close());
    };
    if (!panel.open) panel.showModal();
    picking = true;
    list.scrollTop = 0;
  }
  panel.oncancel = e => {
    e.preventDefault();
    if (starting) { starting = false; finish(); }
  };
  panel.querySelector("#cancelWelcome").onclick = () => { starting = false; finish(); };
  let waking = false;
  for (const event of ["pointerdown", "keydown", "click"]) {
    document.addEventListener(event, e => {
      if (!e.isTrusted) return;
      // The click finishing the tap that opened the picker must not pick a
      // player; it marks a completed board tap to replay afterwards.
      if (event === "click" && waking) {
        waking = false;
        missed = tapped;
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      if (event !== "click") waking = false;
      if (picking || document.hidden) return;
      if (Date.now() - last >= timeout) {
        e.preventDefault();
        e.stopImmediatePropagation();
        waking = event === "pointerdown" && e.button === 0;
        tapped = waking ? e.target.closest?.("#board [data-s]")?.dataset.s : null;
        missed = null;
        show(false);
      } else active();
    }, true);
  }
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("pageshow", schedule);
  window.addEventListener("focus", schedule);
  schedule();
  return { newGame, refresh: () => { if (panel.open) show(starting); who(); } };
}
