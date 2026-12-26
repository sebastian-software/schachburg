import { Chess } from "chess.js";
import { colors } from "./analysis.js";
import { courses, plans, stepKeys } from "./game-plans.js";
import { arrows } from "./arrows.js";
import { icon } from "./symbols.js";
import { announce, keepFocus } from "./panel.js";
import { explainSquares } from "./coaching.js";

// A sample is only for the second hint. Judge the child's move by its effect.
export const exercises = {
  middle: {
    setup: "", focus: ["d4", "e4", "d5", "e5"], sample: "e2e4",
    ask: "Wie kommst du in die Mitte?", hint: "Schau mal zur Mitte. Wer könnte dir dort helfen?",
    accepts: (_, m) => m.piece === "p" && ["d4", "e4"].includes(m.to),
    success: "Damit besetzt du die Mitte. Welche Wege sind jetzt offen?",
  },
  develop: {
    setup: "e4 e5", sample: "g1f3",
    ask: "Springer oder Läufer? Wen holst du als Nächstes raus?", hint: "Wer wartet hinten noch auf seinen ersten Zug?",
    accepts: (_, m) => "nb".includes(m.piece), safe: true,
    success: "So bringst du eine Figur ins Spiel.",
  },
  castle: {
    setup: "e4 e5 Nf3 Nc6 Bc4 Nf6 d3 Bc5 O-O", sample: "e8g8",
    ask: "Wie wär’s mit einer Rochade?", hint: "Bei der Rochade bringst du den König in Sicherheit.",
    accepts: (_, m) => m.isKingsideCastle() || m.isQueensideCastle(),
    success: "Gut versteckt! Dein König verlässt die Mitte und der Turm kommt ins Spiel.",
  },
  escape: {
    fen: "3r2k1/8/8/3p4/4Q3/8/8/6K1 w - - 0 1", sample: "e4f3",
    ask: "escape", hint: "escapeHint", focus: ["d5"],
    accepts: (_, m) => m.from === "e4", safe: true, success: "escapeYes",
  },
  guard: {
    fen: "r5k1/8/8/8/B7/8/8/1R4K1 w - - 0 1", sample: "b1a1",
    ask: "guard", hint: "guardHint", focus: ["a4"],
    accepts: (board, m) => m.from !== "a4" && board.attackers("a4", "w").includes(m.to),
    success: "Die Figur deckt jetzt A4.", arrows: m => [m.to + "a4"],
  },
  check: {
    setup: "e4 f6 a3 a6 Qh5+", sample: "g7g6", focus: ["h5"],
    ask: "Schach! Wie bringst du deinen König in Sicherheit?", hint: "Dein König steht im Schach. Wie kommst du da raus?",
    accepts: (_, m) => m.to === "g6", success: "blockYes",
  },
  take: {
    fen: "3r2k1/8/8/1p1p4/8/2N5/8/6K1 w - - 0 1", sample: "c3b5",
    ask: "take", hint: "takeHint", safe: true,
    accepts: (_, m) => !!m.captured, success: "takeYes",
  },
  fork: {
    fen: "2r3k1/8/8/3N4/8/8/8/6K1 w - - 0 1", sample: "d5e7",
    ask: "fork", hint: "forkHint",
    accepts: (board, m) => m.piece === "n" && board.inCheck() && board.attackers("c8", "w").includes(m.to),
    success: "Das ist eine Gabel! Schwarz muss erst den König retten. Für den Turm bleibt keine Zeit.",
    arrows: m => [m.to + "g8", m.to + "c8"],
  },
  mate: {
    fen: "6k1/5ppp/8/8/3R4/8/8/6K1 w - - 0 1", sample: "d4d8",
    ask: "mate", hint: "mateHint", accepts: board => board.isCheckmate(), success: "mateYes",
  },
};

export function positionFor(task) {
  const board = new Chess(task.fen);
  if (task.setup) for (const move of task.setup.split(" ")) board.move(move);
  // Start without a last-move marker from the setup.
  return new Chess(board.fen());
}

export function attempt(task, board, lan) {
  const move = board.move(lan);
  if (!task.accepts(board, move)) {
    board.undo();
    return { hint: true, message: task.hint };
  }
  if (task.safe) {
    const reply = board.moves({verbose: true}).find(r => r.captured && r.to === move.to);
    if (reply) return { message: "danger", arrows: [reply.lan] };
  }
  return { won: true, message: task.success, arrows: task.arrows?.(move) };
}

const $ = s => document.querySelector(s);
export function planPractice({ progress, prefs, lines, voice, save, modal, sound, refresh, exit }) {
  let key, course, task, board, side, result, help, message;
  const text = () => lines[message] ?? message;
  function speak() {
    if (prefs.sound && prefs.kidsVoice) voice.play(lines[message] ? message : null, text());
  }
  function show(id) {
    message = id;
    refresh();
    speak();
  }
  function start(next) {
    key = next;
    course = courses.find(c => c.steps.includes(key));
    task = exercises[key];
    board = positionFor(task);
    side = board.turn();
    result = null;
    help = 0;
    show(task.ask);
  }
  function choose(lan) {
    const outcome = attempt(task, board, lan);
    result = outcome.hint ? null : outcome;
    if (outcome.hint) help = 1;
    if (outcome.won && !help && !progress.includes(key)) {
      progress.push(key);
      save();
    }
    sound(!!outcome.won);
    show(outcome.message);
  }
  function clue() {
    if (result || help === 2) return start(key);
    help++;
    show(help === 1 ? task.hint : "show");
  }
  function explain() {
    speak();
    modal(plans[key].title, `<div class="explanation"><img src="./hugo.svg" alt="Hugo"><p>${text()}</p></div>
      <div class="guidePage"><h3>Warum hilft dir das?</h3><p>${plans[key].why}</p></div>
      <button id="backPlan">Zum Übungsbrett</button>`, () => {
      $("#backPlan").onclick = () => $("dialog[open]").close();
    });
  }
  function paint(selected) {
    const won = result?.won;
    const i = course.steps.indexOf(key);
    $("#top").innerHTML = `<span class="schoolName">${course.title}</span><button id="leave">Zur Partie</button>`;
    $("#leave").onclick = study.close;
    $("#bottom").innerHTML = `<span>Du spielst ${colors[side]}</span><span>${won ? (help ? "Mit Hilfe geschafft!" : "Geschafft!") : "Aufgabe " + (i + 1) + " von " + course.steps.length}</span>`;
    $("#study").innerHTML = `
      <section class="panel teaching planLesson${won ? " solved" : ""}">
        <div class="row"><h2>Spielpläne</h2><strong>${progress.length} / ${stepKeys.length} gelöst</strong></div>
        <select id="pick" aria-label="Aufgabe wählen">${courses.map(c =>
          '<optgroup label="' + c.title + '">' + c.steps.map(k =>
            '<option value="' + k + '">' + (progress.includes(k) ? "✓ " : "") + plans[k].title + '</option>').join("") + '</optgroup>').join("")}</select>
        <div class="speech"><img src="./hugo.svg" alt="Hugo"><p></p><button class="readMore" aria-label="Hugos Erklärung öffnen">${icon("ChevronRight")}</button></div>
        <div class="pair">
          <button id="clue">${result || help === 2 ? "Nochmal" : help ? "Zug zeigen" : "Hinweis"}</button>
          <button id="nextPlan">${won ? (key === stepKeys.at(-1) ? "Zur Partie" : "Weiter") : "Warum?"}${icon("ChevronRight")}</button>
        </div>
      </section>
      <button id="planVoice" aria-pressed="${prefs.sound && prefs.kidsVoice}">${icon(prefs.sound && prefs.kidsVoice ? "Volume2" : "VolumeX")} Stimme</button>
      <button id="planWhy">${won ? "Warum?" : "Nochmal hören"}</button>`;
    $("#pick").value = key;
    $("#pick").onchange = e => start(e.target.value);
    $("#planVoice").onclick = () => {
      prefs.kidsVoice = !(prefs.sound && prefs.kidsVoice);
      if (prefs.kidsVoice) prefs.sound = true;
      save();
      if (prefs.kidsVoice) speak();
      else voice.stop();
      refresh();
    };
    $("#planWhy").onclick = won ? explain : () => {
      if (prefs.sound && prefs.kidsVoice) speak();
      else $("#planVoice").click();
    };
    $("#clue").onclick = clue;
    $("#nextPlan").onclick = () => {
      if (!won) return explain();
      const next = stepKeys[stepKeys.indexOf(key) + 1];
      if (next) start(next);
      else study.close();
    };
    const focus = help ? [task.sample.slice(0, 2), ...(task.focus ?? [])] : task.focus;
    if (!selected && !result)
      for (const s of focus || []) $('[data-s="' + s + '"]').classList.add("coachSquare");
    if (!selected) arrows(result?.arrows ?? (!result && help === 2 ? [task.sample] : []), study.blackBelow);
    explainSquares($(".speech p"), text(), false);
    announce(text());
  }
  const study = {
    practice: true, explain, choose,
    get board() { return board; },
    get blackBelow() { return side === "b"; },
    get canMove() { return !result; },
    start(k) { document.body.classList.add("learning"); start(k); },
    paint(_, selected) { keepFocus(() => paint(selected), "#pick"); },
    close(silent = false) {
      voice.stop();
      announce("");
      document.body.classList.remove("learning");
      if (silent !== true) exit();
    },
  };
  return study;
}
