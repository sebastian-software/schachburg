import { animal, icon } from "./symbols.js";

const timeout = 30 * 60 * 1000;
const key = "schachburg.lastChoice";
export function welcome({ players, current, choose, create, canCreate, pause, resume, setup }) {
  const panel = document.querySelector("#welcome");
  const modal = document.querySelector("dialog");
  let last = 0, timer, starting = false;
  try { last = Number(sessionStorage.getItem(key)) || 0; } catch {}

  function active() {
    last = Date.now();
    try { sessionStorage.setItem(key, String(last)); } catch {}
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (document.hidden || panel.open) return;
    const left = timeout - (Date.now() - last);
    if (!last || left <= 0 || left > timeout) show(false);
    else timer = setTimeout(schedule, left);
  }
  function finish() {
    panel.close();
    active();
    if (starting) setup();
    else resume();
  }
  function show(newGame) {
    starting = newGame;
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
    list.scrollTop = 0;
  }
  panel.oncancel = e => {
    e.preventDefault();
    if (starting) { starting = false; finish(); }
  };
  panel.querySelector("#cancelWelcome").onclick = () => { starting = false; finish(); };
  for (const event of ["pointerdown", "keydown", "click"]) {
    document.addEventListener(event, e => {
      if (panel.open || document.hidden || !e.isTrusted) return;
      if (Date.now() - last >= timeout) {
        e.preventDefault();
        e.stopImmediatePropagation();
        show(false);
      } else active();
    }, true);
  }
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("pageshow", schedule);
  window.addEventListener("focus", schedule);
  schedule();
  return { newGame: () => show(true), refresh: () => { if (panel.open) show(starting); } };
}
