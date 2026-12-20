import { Chess } from "chess.js";
import tasks from "./mates.json" with { type: "json" };
import { colors, label } from "./analysis.js";
import { arrows } from "./arrows.js";
import { coachText, explainSquares } from "./coaching.js";
import { announce, keepFocus } from "./panel.js";
import { icon } from "./symbols.js";

const $ = s => document.querySelector(s);
const pick = list => list[Math.floor(Math.random() * list.length)];
const bags = new Map();
let last, level = 3;

function deal() {
  let bag = bags.get(level);
  if (!bag?.length) {
    bag = tasks.filter(task => task.n === level);
    bags.set(level, bag);
  }
  last = pick(bag.filter(task => task !== last));
  bag.splice(bag.indexOf(last), 1);
  return last;
}

// Choose among the most stubborn defences, including after an alternative solution.
function distance(node) {
  return Math.min(...Object.values(node.good).map(replies =>
    1 + Math.max(0, ...Object.values(replies).map(distance))));
}
function defend(answers) {
  const moves = Object.keys(answers);
  const longest = Math.max(...moves.map(m => distance(answers[m])));
  return pick(moves.filter(m => distance(answers[m]) === longest));
}

export function matePractice({ refresh, exit, sound }) {
  let task, game, node, timer, feedback, hint, state, human;
  const steps = [];
  const study = {
    practice: true,
    get board() { return game; },
    get blackBelow() { return human === "b"; },
    get canMove() { return state === "play"; },
    start() {
      document.body.classList.add("learning");
      restart(deal());
    },
    close(silent = false) {
      clearTimeout(timer);
      announce("");
      document.body.classList.remove("learning");
      if (silent !== true) exit();
    },
    choose,
    paint(_, selected) { keepFocus(() => paint(selected), "#pick"); },
  };

  function restart(next) {
    clearTimeout(timer);
    task = node = next;
    game = new Chess(task.fen);
    human = game.turn();
    steps.length = hint = 0;
    state = "play";
    feedback = level === 1 ? "Welches Schach ist sofort matt?"
      : "Du hast " + level + " eigene Züge. Wo könnte der König noch entkommen?";
    refresh();
  }
  function retry() {
    clearTimeout(timer);
    if (game.turn() === human) game.undo();
    game.undo();
    node = steps.pop();
    state = "play";
    hint = 0;
    feedback = "Versuch einen anderen Weg. Welche Fluchtfelder hat der König?";
    refresh();
  }
  function choose(lan) {
    if (!study.canMove) return;
    const answers = node.good[lan];
    steps.push(node);
    hint = 0;
    game.move(lan);
    if (game.isCheckmate()) {
      state = "won";
      feedback = "Schachmatt! Stark gespielt. Der König hat keinen Ausweg mehr.";
      sound(true);
    } else if (game.isDraw()) {
      state = "miss";
      feedback = game.isStalemate() ? "Patt! Der König steht nicht im Schach, aber es gibt keinen Zug mehr."
        : "Remis! Für ein Matt fehlt jetzt das Material.";
    } else {
      state = "reply";
      feedback = "Wie kann sich " + colors[game.turn()] + " jetzt wehren?";
      sound(false);
      timer = setTimeout(() => {
        const reply = answers ? defend(answers) : node.bad[lan];
        const checked = game.isCheck();
        const move = game.move(reply);
        sound(!!move.captured);
        if (!answers) {
          state = "miss";
          feedback = label(move) + ". " + (game.isCheckmate() ? "Damit setzt dich dein Gegner matt!"
            : move.captured ? "So fällt deine Figur. Versuch’s noch mal!"
            : move.piece === "k" ? "Hier entkommt der König. Wie sperrst du ihm den Weg ab?"
            : checked ? "Die Figur blockt dein Schach. Wie kommst du daran vorbei?"
            : "So klappt das Matt nicht rechtzeitig. Versuch’s noch mal!");
        } else {
          state = "play";
          node = answers[reply];
          const left = level - steps.length;
          feedback = label(move) + ". " + (left === 1 ? "Jetzt fehlt nur noch das Matt!" : "Noch " + left + " Züge. Wie geht’s weiter?");
        }
        refresh();
      }, 520);
    }
    refresh();
  }
  function paint(selected) {
    const won = state === "won", missed = state === "miss";
    const side = colors[study.blackBelow ? "b" : "w"];
    const candidate = Object.keys(node.good)[0];
    const lastMove = game.history({ verbose: true }).at(-1);
    $("#top").innerHTML = '<span class="schoolName">Mattaufgaben</span><button id="leave">Zur Partie</button>';
    $("#leave").onclick = study.close;
    $("#bottom").innerHTML = "<span>Du spielst " + side + "</span><span>" +
      (won ? "Schachmatt!" : missed ? "Noch mal?" : state === "reply" ? "Gegenzug …" : "Zug " + (steps.length + 1) + " von " + level) + "</span>";
    $("#study").innerHTML = `
      <section class="panel teaching">
        <div class="row"><h2>Schwierigkeit</h2></div>
        <select id="pick" aria-label="Matt in wie vielen Zügen?">
          ${[1,2,3].map(n => '<option value="' + n + '">Matt in ' + n + '</option>').join("")}
        </select>
        <div class="speech"><img src="./hugo.svg" alt="Hugo"><p></p><button class="readMore" aria-label="Hugos Erklärung öffnen">${icon("ChevronRight")}</button></div>
        <div class="pair">
          <button id="clue" ${state === "reply" || won ? "disabled" : ""}>${won ? "Gelöst!" : missed ? "Zug ändern" : ["Hinweis","Zug zeigen","Ausblenden"][hint]}</button>
          <button id="nextMate">${icon("RefreshCw")} Neue Aufgabe</button>
        </div>
      </section>
      <button id="restartMate">${icon("RotateCcw")} Von vorne</button>`;
    $("#pick").value = String(level);
    $("#pick").onchange = e => { level = +e.target.value; restart(deal()); };
    $("#nextMate").onclick = () => restart(deal());
    $("#restartMate").onclick = () => restart(task);
    $("#restartMate").disabled = !steps.length && !hint;
    $("#clue").onclick = () => {
      if (missed) return retry();
      hint = (hint + 1) % 3;
      refresh();
    };
    let text = feedback;
    if (hint === 1) text = "Schau dir die Figur auf " + candidate.slice(0, 2) + " an. Wohin kann sie ziehen?";
    if (hint === 2) text = "Probier mal " + label(game.moves({verbose:true}).find(m => m.lan === candidate)) + ".";
    if (!selected && hint === 2) arrows([candidate], study.blackBelow);
    else if (missed && lastMove?.color !== human) arrows([lastMove.lan], study.blackBelow);
    explainSquares($(".speech p"), text, !selected && hint > 0);
    announce(coachText(text));
  }
  return study;
}
