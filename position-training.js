import { Chess } from "chess.js";
import { colors, label } from "./analysis.js";
import { arrows } from "./arrows.js";
import { coachText, explainSquares } from "./coaching.js";
import { classic, search, stop } from "./engine.js";
import { announce, keepFocus } from "./panel.js";
import { icon } from "./symbols.js";
import { materialReply, modes, prize, scenarios } from "./scenarios.js";

const $ = s => document.querySelector(s);
const goals = {
  material: "Gewinne in zwei Zügen sicher einen Turm oder die Dame.",
  survive: "Im nächsten Zug droht Matt. Wie rettest du deinen König?",
  draw: "Du stehst schlechter. Rette dich ins Remis!",
  win: "Du hast den Vorteil. Spiele gegen Stockfish bis zum Matt.",
};
const bags = new Map();
let kind = "material";
function deal() {
  let bag = bags.get(kind);
  if (!bag?.length) {
    bag = scenarios.filter(s => s.kind === kind);
    bags.set(kind, bag);
  }
  return bag.splice(Math.floor(Math.random() * bag.length), 1)[0];
}

export function positionTraining({ refresh, sound, exit }) {
  let task, game, human, state, text, hint, arrow, timer, searching;
  function cancel() {
    clearTimeout(timer);
    if (searching) stop();
    searching = false;
  }
  function show(next, message, line = "") {
    state = next;
    text = message;
    arrow = line;
    refresh();
  }
  function reset(next) {
    cancel();
    task = next;
    game = new Chess(task.fen);
    human = game.turn();
    hint = false;
    show("play", goals[kind]);
  }
  function undo() {
    cancel();
    if (game.turn() === human) game.undo();
    game.undo();
    hint = false;
    show("play", goals[kind]);
  }
  function engine(callback) {
    searching = true;
    search(game, null, lan => {
      searching = false;
      callback(lan || classic(game, "medium"));
    }, "normal", task.fen);
  }
  function sample() {
    const history = game.history({verbose:true});
    return history.every((m,i) => m.lan === task.line[i]) ? task.line[history.length] : null;
  }
  function clue() {
    if (!hint) {
      hint = true;
      show("play", game.history().length ? goals[kind] : task.hint);
      return;
    }
    function suggest(lan) {
      const move = game.moves({verbose:true}).find(m => m.lan === lan);
      show("play", "Versuch mal " + label(move) + ".", lan);
    }
    const candidate = sample() || (kind === "material" && game.moves({verbose:true})
      .find(m => prize(m) || m.san.endsWith("#"))?.lan);
    if (candidate) suggest(candidate);
    else {
      show("hint", "Hugo sucht einen Zug …");
      engine(suggest);
    }
  }
  function finish() {
    if (!game.isGameOver()) return false;
    if (game.isCheckmate()) {
      if (game.turn() === human) show("miss", "Schachmatt. Wie kannst du den Angriff früher stoppen?");
      else show("won", "Schachmatt! Du hast gewonnen.");
    } else {
      const why = game.isStalemate() ? "Patt!" : game.isThreefoldRepetition()
        ? "Die gleiche Stellung zum dritten Mal!" : game.isInsufficientMaterial()
          ? "Niemand hat genug Material für ein Matt." : "Remis.";
      const ok = kind === "draw" || kind === "survive";
      show(ok ? "won" : "miss", why + (ok ? " Remis gerettet!" : " Versuch’s noch mal."));
    }
    return true;
  }
  function respond(lan, failed = false) {
    const reply = game.move(lan);
    sound(!!reply.captured);
    if (finish()) return;
    if (failed) show("miss", label(reply) + ". So entkommt dein Ziel. Versuche es mit Schach.", reply.lan);
    else show("play", label(reply) + ". " + (kind === "material" ? "Welche Figur kannst du jetzt gewinnen?"
      : game.isCheck() ? "Schach! Bring deinen König in Sicherheit." : "Wie geht’s weiter?"));
  }
  function choose(lan) {
    if (state !== "play") return;
    hint = false;
    const move = game.move(lan);
    sound(!!move.captured);
    if (kind === "material" && prize(move))
      return show("won", "Geschafft! Du hast " + (move.captured === "q" ? "die Dame" : "den Turm") + " gewonnen.");
    if (finish()) return;
    if (kind === "survive") {
      const mate = game.moves({verbose:true}).find(m => m.san.endsWith("#"));
      if (!mate) return show("won", "Gut verteidigt! Dein Gegner kann jetzt nicht mehr sofort mattsetzen.");
      show("reply", "Prüfen wir den Angriff …");
      timer = setTimeout(() => {
        game.move(mate);
        sound(true);
        show("miss", label(mate) + " setzt dich matt. Wie verhinderst du das?", mate.lan);
      }, 500);
      return;
    }
    if (kind === "material" && game.history().length >= 3)
      return show("miss", "Das gewinnt keine schwere Figur sicher. Schau noch mal genau hin.");
    show("reply", colors[game.turn()] + " ist am Zug …");
    timer = setTimeout(() => {
      if (kind === "material") {
        const {move, escaped} = materialReply(game);
        respond(move.lan, escaped);
      } else if (sample()) respond(sample());
      else engine(respond);
    }, 420);
  }
  function paint(selected) {
    const busy = state === "hint" || state === "reply", won = state === "won";
    const count = game.history().length;
    $("#top").innerHTML = '<span class="schoolName">Stellungstraining</span><button id="leave">Zur Partie</button>';
    $("#leave").onclick = study.close;
    $("#bottom").innerHTML = "<span>Du spielst " + colors[human] + "</span><span>" +
      (won ? "Gelöst!" : state === "miss" ? "Noch mal?" : busy ? "Einen Moment …" : "Du am Zug") + "</span>";
    $("#study").innerHTML = `
      <section class="panel teaching">
        <div class="row"><h2>Dein Ziel</h2></div>
        <select id="pick" aria-label="Trainingsziel">
          ${Object.entries(modes).map(([id,title]) => '<option value="' + id + '">' + title + '</option>').join("")}
        </select>
        <div class="speech"><img src="./hugo.svg" alt="Hugo"><p></p><button class="readMore" aria-label="Hugos Erklärung öffnen">${icon("ChevronRight")}</button></div>
        <div class="pair">
          <button id="clue" ${busy || won ? "disabled" : ""}>${won ? "Gelöst!" : state === "miss" ? "Zug ändern" : arrow ? "Ausblenden" : hint ? "Zug zeigen" : "Hinweis"}</button>
          <button id="nextPosition">${icon("RefreshCw")} Neue Aufgabe</button>
        </div>
      </section>
      <button id="backPosition" ${!count || busy ? "disabled" : ""}>${icon("ChevronLeft")} Zurück</button>
      <button id="restartPosition">${icon("RotateCcw")} Von vorne</button>`;
    $("#pick").value = kind;
    $("#pick").onchange = e => { kind = e.target.value; reset(deal()); };
    $("#nextPosition").onclick = () => reset(deal());
    $("#restartPosition").onclick = () => reset(task);
    $("#backPosition").onclick = undo;
    $("#clue").onclick = () => {
      if (state === "miss") return undo();
      if (arrow) { hint = false; show("play", goals[kind]); }
      else clue();
    };
    if (arrow && !selected) arrows([arrow], study.blackBelow);
    explainSquares($(".speech p"), text, !selected && !!arrow);
    announce(coachText(text));
  }
  const study = {
    practice: true,
    get board() { return game; },
    get blackBelow() { return human === "b"; },
    get canMove() { return state === "play"; },
    start() { document.body.classList.add("learning"); reset(deal()); },
    close(silent = false) {
      cancel();
      announce("");
      document.body.classList.remove("learning");
      if (silent !== true) exit();
    },
    choose,
    paint(_, selected) { keepFocus(() => paint(selected), "#pick"); },
  };
  return study;
}
